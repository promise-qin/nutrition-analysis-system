import { useMemo, useState } from 'react';
import {
  ModalForm,
  ProFormSelect,
  ProFormText,
} from '@ant-design/pro-components';
import { Form, TreeSelect } from 'antd';
import useSwr from 'swr';
import { request } from '../../api/client';
import type { DeptSimpleRespVO, UserRespVO, UserSaveReqVO } from '../../api';

// 001 T7：用户创建/编辑 ModalForm（plan D8）——受控 open（编辑由行操作触发，
// trigger 自动模式不适合）；编辑回显用 ProTable 行数据（page 接口返回 UserRespVO
// 全量字段——省一次 getUser 请求，官方 UserForm 走 getUser 因其列表不带部门名等字段）；
// username/password 仅创建态渲染（官方 v-if 同款——条件卸载即不注册不校验；
// 编辑态请求体 username 取行数据回填：后端 @NotBlank 无编辑豁免）；
// 校验规则对齐后端注解（UserSaveReqVO 实锚；mobile 前端正则为简化口径——
// 后端 @Mobile 号段细分正则更严，宽松放行项由后端 400 兜底）。

export interface UserFormValues {
  username?: string;
  nickname?: string;
  password?: string;
  deptId?: number;
  mobile?: string;
  email?: string;
  sex?: number;
  remark?: string;
}

/** 部门扁平列表 → antd TreeSelect treeData（DeptSimpleRespVO {id,name,parentId}） */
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

/** 编辑回显初始值：行数据 → 表单字段（丢弃列表态特有的 id/status 等非表单字段） */
function toFormValues(record: UserRespVO | undefined): UserFormValues {
  if (record === undefined) {
    return {};
  }
  return {
    nickname: record.nickname,
    deptId: record.deptId,
    mobile: record.mobile,
    email: record.email,
    sex: record.sex,
    remark: record.remark,
  };
}

const SEX_OPTIONS = [
  { value: 0, label: '未知' },
  { value: 1, label: '男' },
  { value: 2, label: '女' },
];

export function UserForm({
  open,
  record,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  /** 编辑目标行数据（undefined = 创建态）——ProTable 行数据即 UserRespVO 全量 */
  record: UserRespVO | undefined;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const isEdit = record !== undefined;
  // 部门树：SWR 承载非分页数据（T4 数据分工）；仅弹窗打开时拉取
  const { data: deptList } = useSwr<DeptSimpleRespVO[]>(
    open ? '/system/dept/simple-list' : null,
  );
  const deptTree = useMemo(() => buildDeptTree(deptList ?? []), [deptList]);

  const [submitting, setSubmitting] = useState(false);

  const handleFinish = async (values: UserFormValues) => {
    // 契约 UserSaveReqVO 的 username/nickname/password 标 required（T19 登记的
    // schema 噪声家族——后端 @AssertTrue 仅豁免编辑态 password，username @NotBlank
    // 编辑态同样必带——取行数据值回填）；表单校验规则已保证创建态必填字段存在，
    // 类型断言同 T5 登录页先例；编辑态 delete 后运行时省略 password
    const body: Partial<UserSaveReqVO> = {
      id: record?.id,
      username: values.username ?? record?.username,
      nickname: values.nickname,
      password: values.password,
      deptId: values.deptId,
      mobile: values.mobile,
      email: values.email,
      sex: values.sex,
      remark: values.remark,
    };
    if (isEdit) {
      delete body.password;
    }
    setSubmitting(true);
    try {
      await request(isEdit ? '/system/user/update' : '/system/user/create', {
        method: isEdit ? 'PUT' : 'POST',
        body: body as UserSaveReqVO,
      });
      onSuccess();
      return true; // ModalForm：真值才关窗（请求失败 reject 时停留）
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalForm<UserFormValues>
      title={isEdit ? '修改用户' : '新增用户'}
      open={open}
      onOpenChange={onOpenChange}
      modalProps={{ destroyOnHidden: true, confirmLoading: submitting }}
      initialValues={toFormValues(record)}
      onFinish={handleFinish}
      width={480}
    >
      <ProFormText
        name="nickname"
        label="用户昵称"
        placeholder="请输入用户昵称"
        rules={[
          { required: true, message: '用户昵称不能为空' },
          { max: 30, message: '用户昵称长度不能超过 30 个字符' },
        ]}
      />
      {isEdit ? null : (
        <ProFormText
          name="username"
          label="用户账号"
          placeholder="请输入用户账号"
          rules={[
            { required: true, message: '用户账号不能为空' },
            {
              pattern: /^[a-zA-Z0-9]{4,30}$/,
              message: '用户账号由数字、字母组成，长度 4-30 位',
            },
          ]}
        />
      )}
      {isEdit ? null : (
        <ProFormText.Password
          name="password"
          label="用户密码"
          placeholder="请输入用户密码"
          rules={[
            { required: true, message: '用户密码不能为空' },
            { min: 4, max: 16, message: '密码长度为 4-16 位' },
          ]}
        />
      )}
      <Form.Item name="deptId" label="归属部门">
        <TreeSelect
          treeData={deptTree}
          treeDefaultExpandAll
          allowClear
          placeholder="请选择归属部门"
        />
      </Form.Item>
      <ProFormText
        name="mobile"
        label="手机号码"
        placeholder="请输入手机号码"
        rules={[
          {
            pattern: /^1[3-9]\d{9}$/,
            message: '请输入正确的手机号码',
          },
        ]}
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
        name="sex"
        label="用户性别"
        placeholder="请选择用户性别"
        options={SEX_OPTIONS}
      />
      <ProFormText name="remark" label="备注" placeholder="请输入备注" />
    </ModalForm>
  );
}
