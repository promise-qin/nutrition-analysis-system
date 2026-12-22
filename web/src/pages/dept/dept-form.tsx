import { useMemo, useState } from 'react';
import { Form, Select, TreeSelect } from 'antd';
import {
  ModalForm,
  ProFormDigit,
  ProFormSelect,
  ProFormText,
} from '@ant-design/pro-components';
import useSwr from 'swr';
import { request } from '../../api/client';
import type {
  DeptRespVO,
  DeptSaveReqVO,
  DeptSimpleRespVO,
  UserSimpleRespVO,
} from '../../api';

// 001 T9：部门创建/编辑 ModalForm（plan D8——官方 DeptForm.vue 同形态）。
// 编辑回显用行数据（/dept/list 返回 DeptRespVO 全量——T7/T8 先例，省 get
// 请求）；parentId 树头插虚拟根「顶级部门」value=0（官方同款——后端
// validateParentDept 对 PARENT_ID_ROOT=0 直接放行）；受控展开（TreeSelect
// 异步数据下 treeDefaultExpandAll 不生效——T8 复审 P2-1 同族坑）；校验规则
// 对齐 DeptSaveReqVO 注解（phone 前端手机号正则为官方同款简化口径——后端
// 仅 @Size(max=11) 400 兜底）。

export interface DeptFormValues {
  parentId?: number;
  name?: string;
  sort?: number;
  leaderUserId?: number;
  phone?: string;
  email?: string;
  status?: number;
}

/** 部门扁平列表 → antd TreeSelect treeData（user-form buildDeptTree 先例同构） */
interface DeptTreeNode {
  value: number;
  title: string;
  children?: DeptTreeNode[];
}

function buildDeptTree(list: DeptSimpleRespVO[]): DeptTreeNode[] {
  const nodeMap = new Map<number, DeptTreeNode>();
  for (const dept of list) {
    nodeMap.set(dept.id, { value: dept.id, title: dept.name });
  }
  const roots: DeptTreeNode[] = [];
  for (const dept of list) {
    const node = nodeMap.get(dept.id);
    if (node === undefined) {
      continue;
    }
    const parent = dept.parentId === 0 ? undefined : nodeMap.get(dept.parentId);
    if (parent === undefined) {
      roots.push(node);
    } else {
      parent.children = [...(parent.children ?? []), node];
    }
  }
  return roots;
}

/** 收集树全部节点 value（受控展开派生全集用） */
function collectNodeValues(nodes: DeptTreeNode[]): number[] {
  const values: number[] = [];
  const collect = (list: DeptTreeNode[]) => {
    for (const node of list) {
      values.push(node.value);
      if (node.children !== undefined) {
        collect(node.children);
      }
    }
  };
  collect(nodes);
  return values;
}

/** TreeSelect 展开键类型（antd SafeKey 收窄——string|number） */
type TreeExpandKey = string | number;

/** 编辑回显初始值：行数据 → 表单字段（丢弃 id/createTime 等非表单字段） */
function toFormValues(record: DeptRespVO | undefined): DeptFormValues {
  if (record === undefined) {
    // 创建态默认：顶级部门 + 启用（官方表单语义的等价默认）
    return { parentId: 0, status: 0 };
  }
  return {
    parentId: record.parentId,
    name: record.name,
    sort: record.sort,
    leaderUserId: record.leaderUserId,
    phone: record.phone,
    email: record.email,
    status: record.status,
  };
}

const STATUS_OPTIONS = [
  { value: 0, label: '启用' },
  { value: 1, label: '停用' },
];

export function DeptForm({
  open,
  record,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  /** 编辑目标行数据（undefined = 创建态）——ProTable 行数据即 DeptRespVO 全量 */
  record: DeptRespVO | undefined;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const isEdit = record !== undefined;
  // 部门树/用户列表：SWR 承载非分页数据（T4 数据分工）；仅弹窗打开时拉取
  const { data: deptList } = useSwr<DeptSimpleRespVO[]>(
    open ? '/system/dept/simple-list' : null,
  );
  const { data: userList } = useSwr<UserSimpleRespVO[]>(
    open ? '/system/user/simple-list' : null,
  );

  const selectTree = useMemo(() => {
    // 树头插虚拟根「顶级部门」value=0（官方同款——选中即顶级 parentId）
    return [
      {
        value: 0,
        title: '顶级部门',
        children: buildDeptTree(deptList ?? []),
      },
    ];
  }, [deptList]);
  const allTreeKeys = useMemo(
    () => collectNodeValues(selectTree),
    [selectTree],
  );

  // 受控展开：数据到达即展开全部；用户折叠后覆盖派生；关闭时重置
  const [userTreeExpanded, setUserTreeExpanded] = useState<
    TreeExpandKey[] | undefined
  >(undefined);
  const treeExpandedKeys: TreeExpandKey[] = userTreeExpanded ?? allTreeKeys;

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setUserTreeExpanded(undefined);
    }
    onOpenChange(next);
  };

  const [submitting, setSubmitting] = useState(false);

  const handleTreeExpand = (keys: TreeExpandKey[]) => {
    setUserTreeExpanded([...keys]);
  };

  const handleFinish = async (values: DeptFormValues) => {
    // 契约 DeptSaveReqVO 的 name/sort/status 标 required——表单校验规则已
    // 保证创建/编辑态均存在，类型断言同 T5/T7 先例。可选字段清空语义（拍板 B
    // 后已修复，2026-12-22）：leaderUserId 经 Select allowClear 得 undefined →
    // JSON.stringify 省略键 → 后端 null → DeptDO.leaderUserId 已加
    // @TableField(updateStrategy = FieldStrategy.ALWAYS)（上游搁置 issue 的
    // vendored 补丁，UPSTREAM.md 登记）→ null 进 SET 正常清空；phone/email
    // 退格清空得 ''（空串）→ 序列化为空串 → NOT_NULL 策略只判 null → 空串
    // 进 SET 可清空。null 与空串两通道现均可清空，三字段行为一致。
    const body: DeptSaveReqVO = {
      id: record?.id,
      parentId: values.parentId,
      name: values.name,
      sort: values.sort,
      status: values.status,
      leaderUserId: values.leaderUserId,
      phone: values.phone,
      email: values.email,
    } as DeptSaveReqVO;
    setSubmitting(true);
    try {
      await request(isEdit ? '/system/dept/update' : '/system/dept/create', {
        method: isEdit ? 'PUT' : 'POST',
        body,
      });
      onSuccess();
      return true; // ModalForm：真值才关窗（请求失败 reject 时停留）
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalForm<DeptFormValues>
      title={isEdit ? '修改部门' : '新增部门'}
      open={open}
      onOpenChange={handleOpenChange}
      modalProps={{ destroyOnHidden: true, confirmLoading: submitting }}
      initialValues={toFormValues(record)}
      onFinish={handleFinish}
      width={480}
    >
      <Form.Item
        name="parentId"
        label="上级部门"
        rules={[{ required: true, message: '上级部门不能为空' }]}
      >
        <TreeSelect
          treeData={selectTree}
          treeExpandedKeys={treeExpandedKeys}
          onTreeExpand={(keys) => handleTreeExpand([...keys])}
          placeholder="请选择上级部门"
        />
      </Form.Item>
      <ProFormText
        name="name"
        label="部门名称"
        placeholder="请输入部门名称"
        rules={[
          { required: true, message: '部门名称不能为空' },
          { max: 30, message: '部门名称长度不能超过 30 个字符' },
        ]}
      />
      <ProFormDigit
        name="sort"
        label="显示排序"
        placeholder="请输入显示排序"
        min={0}
        fieldProps={{ precision: 0 }}
        rules={[{ required: true, message: '显示排序不能为空' }]}
      />
      <Form.Item name="leaderUserId" label="负责人">
        <Select
          allowClear
          placeholder="请选择负责人"
          options={(userList ?? []).map((user) => ({
            value: user.id,
            label: user.nickname,
          }))}
        />
      </Form.Item>
      <ProFormText
        name="phone"
        label="联系电话"
        placeholder="请输入联系电话"
        rules={[{ pattern: /^1[3-9]\d{9}$/, message: '请输入正确的联系电话' }]}
      />
      <ProFormText
        name="email"
        label="邮箱"
        placeholder="请输入邮箱"
        rules={[
          { type: 'email', message: '请输入正确的邮箱地址' },
          { max: 50, message: '邮箱长度不能超过 50 个字符' },
        ]}
      />
      <ProFormSelect
        name="status"
        label="状态"
        placeholder="请选择状态"
        options={STATUS_OPTIONS}
        rules={[{ required: true, message: '状态不能为空' }]}
      />
    </ModalForm>
  );
}
