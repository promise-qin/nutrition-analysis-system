import { useEffect, useMemo, useState } from 'react';
import {
  App,
  Checkbox,
  Form,
  Input,
  Modal,
  Radio,
  Space,
  Tree,
  theme,
} from 'antd';
import type { Key } from 'react';
import useSwr from 'swr';
import { request } from '../../api/client';
import type { MenuSimpleRespVO, TenantPackageRespVO } from '../../api';
import {
  buildSimpleTree,
  collectTreeKeys,
  gatherSubmitKeys,
} from '../role/tree-utils';

// 001 T10：租户套餐创建/编辑弹窗（plan D8——官方 tenantPackage/
// TenantPackageForm.vue 同形态）。menuIds 菜单树勾选完整复用 T8
// menu-assign-form 模式：父子联动（checkStrictly={false}，勾选集回显只喂
// 叶子——父勾/半选由联动自动算）+ 提交纯函数合并半选父节点（gatherSubmitKeys
// ——官方 getCheckedKeys(false)+getHalfCheckedKeys() 等价物）+ 受控展开
// （SWR 异步数据下 defaultExpandAll 失效——T8 复审 P2-1）+ 虚拟滚动
// （height=360，菜单 3490 节点）+ 空集提交防护（后端 menuIds 为 @NotNull
// 非 @NotEmpty——空集可过校验并级联清光所有使用该套餐租户的角色权限，
// 故前端 ready 门禁为唯一防线——复审 P2-1 核正+P2-5 回显在途禁树）。
// 增强项（官方无此提示，本仓加）：编辑态提交前确认——菜单变化将级联
// 更新所有使用该套餐的租户（后端 updateTenantPackage:63-66 级联实锚）。

interface TenantPackageFormValues {
  id?: number;
  name?: string;
  status?: number;
  remark?: string;
}

/** 状态选项（CommonStatusEnum：0=启用 1=停用） */
const STATUS_OPTIONS = [
  { value: 0, label: '启用' },
  { value: 1, label: '停用' },
];

function TenantPackageFormInner({
  record,
  onSuccess,
  onClose,
}: {
  /** 编辑目标（undefined = 创建态）——编辑回显走 get（行数据无 menuIds） */
  record: TenantPackageRespVO | undefined;
  onSuccess: () => void;
  onClose: () => void;
}) {
  const { message, modal } = App.useApp();
  const { token } = theme.useToken();
  const isEdit = record !== undefined;
  const [form] = Form.useForm<TenantPackageFormValues>();
  const [submitting, setSubmitting] = useState(false);

  // 菜单树：SWR 承载非分页数据（T4 数据分工）；弹窗打开（Inner 挂载）即拉取
  const { data: menuList } = useSwr<MenuSimpleRespVO[]>(
    '/system/menu/simple-list',
  );

  // 编辑回显：get 端点取套餐全量（行数据不含 menuIds——列表无该列）
  const [menuIds, setMenuIds] = useState<number[] | null | undefined>(
    undefined,
  );
  useEffect(() => {
    if (!isEdit || record?.id === undefined) {
      return;
    }
    let cancelled = false;
    const load = async () => {
      try {
        const detail = await request<TenantPackageRespVO>(
          '/system/tenant-package/get',
          { params: { id: record.id } },
        );
        if (!cancelled) {
          setMenuIds(detail.menuIds ?? []);
        }
      } catch {
        if (!cancelled) {
          setMenuIds(null); // 加载失败：空树态呈现，toast 已由 client 层报
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [isEdit, record?.id]);

  const { tree, leafKeys } = useMemo(
    () => buildSimpleTree(menuList ?? []),
    [menuList],
  );

  // 回显派生：只保留叶子（antd 联动自动算父勾/半选态）——树与勾选集
  // 双就绪才落回显（T8 同款双依赖）
  const leafSet = useMemo(() => new Set(leafKeys), [leafKeys]);
  const leafChecked = useMemo(() => {
    if (menuIds === undefined || menuIds === null) {
      return [];
    }
    return menuIds.map(String).filter((k) => leafSet.has(k));
  }, [menuIds, leafSet]);

  const allKeys = useMemo(() => collectTreeKeys(tree), [tree]);

  // 受控展开：数据到达时展开全部；用户折叠后覆盖派生（T8 同款）
  const [userExpanded, setUserExpanded] = useState<Key[] | undefined>(
    undefined,
  );
  const expandedKeys: Key[] = userExpanded ?? allKeys;

  // 勾选态：用户未触碰时为派生回显，触碰后为用户集（覆盖）——T8 同款
  const [userChecked, setUserChecked] = useState<Key[] | undefined>(undefined);
  const checkedKeys: Key[] = userChecked ?? leafChecked;

  const checkedKeySet = useMemo(
    () => new Set(checkedKeys.map(String)),
    [checkedKeys],
  );

  // 数据就绪防护（创建态树到即就绪；编辑态回显在途/失败禁止提交——
  // 空集提交会把套餐菜单清光并级联砍掉所有租户权限）
  const ready = isEdit
    ? tree.length > 0 && menuIds !== undefined && menuIds !== null
    : tree.length > 0;

  // 初始值：创建态默认启用（官方 CommonStatusEnum.ENABLE 同款）
  const initialValues: TenantPackageFormValues = useMemo(
    () =>
      record === undefined
        ? { status: 0 }
        : { name: record.name, status: record.status, remark: record.remark },
    [record],
  );

  const handleOk = async () => {
    const values = await form.validateFields();
    if (!ready) {
      return;
    }
    // 提交集：勾选 + 有勾选后代的祖先（半选父节点入库，纯函数计算）
    const submitKeys: string[] = [];
    gatherSubmitKeys(tree, checkedKeySet, submitKeys);

    // 级联确认（编辑态增强）：菜单变化将级联更新所有使用该套餐的租户
    if (isEdit) {
      const menuChanged =
        submitKeys.length !== (menuIds ?? []).length ||
        submitKeys.some((k) => !(menuIds ?? []).includes(Number(k)));
      if (menuChanged) {
        const confirmed = await modal.confirm({
          title: '菜单权限变更确认',
          content:
            '套餐的菜单权限变化后，所有使用该套餐的租户，其角色权限将被级联更新（超出套餐范围的角色权限会被移除）。确认提交吗？',
          okText: '确认变更',
        });
        if (!confirmed) {
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      const body = {
        id: record?.id,
        name: values.name,
        status: values.status,
        remark: values.remark,
        menuIds: submitKeys.map(Number),
      };
      await request(
        isEdit
          ? '/system/tenant-package/update'
          : '/system/tenant-package/create',
        {
          method: isEdit ? 'PUT' : 'POST',
          body,
        },
      );
      message.success(isEdit ? '修改成功' : '新增成功');
      onSuccess();
      onClose();
    } catch {
      // 错误 toast 已由 client 层统一呈现；弹窗停留可重试
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={isEdit ? '修改套餐' : '新增套餐'}
      open
      onOk={() => void handleOk()}
      onCancel={onClose}
      confirmLoading={submitting}
      okButtonProps={{ disabled: !ready }}
      width={520}
    >
      <Form
        form={form}
        labelCol={{ span: 5 }}
        style={{ marginTop: 16 }}
        initialValues={initialValues}
      >
        <Form.Item
          name="name"
          label="套餐名"
          rules={[{ required: true, message: '套餐名不能为空' }]}
        >
          <Input placeholder="请输入套餐名" maxLength={30} />
        </Form.Item>
        <Form.Item
          name="status"
          label="状态"
          rules={[{ required: true, message: '状态不能为空' }]}
        >
          <Radio.Group
            options={STATUS_OPTIONS}
            optionType="button"
            buttonStyle="solid"
          />
        </Form.Item>
        <Form.Item label="菜单权限">
          <Space direction="vertical" style={{ width: '100%' }}>
            <Checkbox
              checked={
                checkedKeys.length > 0 && checkedKeys.length === allKeys.length
              }
              indeterminate={
                checkedKeys.length > 0 && checkedKeys.length < allKeys.length
              }
              disabled={!ready}
              onChange={(e) => {
                // 全选/全不选（联动模式勾父即全勾子——全集即全选）
                setUserChecked(e.target.checked ? allKeys : []);
              }}
            >
              全选/全不选
            </Checkbox>
            <div
              style={{
                border: `1px solid ${token.colorBorder}`,
                padding: 8,
                borderRadius: 6,
              }}
            >
              {/* height=360 启用虚拟滚动——菜单 simple-list 全量 3490 节点；
                  回显在途禁交互（复审 P2-5：在途触碰固化 userChecked 会
                  覆盖回显，套餐级联语义下静默丢菜单风险——就绪前禁树） */}
              <Tree
                checkable
                checkStrictly={false}
                checkedKeys={checkedKeys}
                disabled={!ready}
                onCheck={(keys) => {
                  setUserChecked(keys as Key[]);
                }}
                expandedKeys={expandedKeys}
                onExpand={(keys) => {
                  setUserExpanded(keys);
                }}
                treeData={tree}
                height={360}
              />
            </div>
          </Space>
        </Form.Item>
        <Form.Item name="remark" label="备注">
          <Input.TextArea placeholder="请输入备注" maxLength={500} showCount />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export function TenantPackageForm({
  open,
  record,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  /** 编辑目标行数据（undefined = 创建态） */
  record: TenantPackageRespVO | undefined;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  // 条件渲染：open 且 record 语义成立才挂载 Inner（卸载即重置——T8 先例）
  const inner =
    open && (record === undefined || record.id !== undefined) ? (
      <TenantPackageFormInner
        record={record}
        onClose={() => onOpenChange(false)}
        onSuccess={onSuccess}
      />
    ) : null;
  return inner;
}
