import { useRef, useState } from 'react';
import dayjs from 'dayjs';
import { App, Button, Tag } from 'antd';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { ProTable } from '@ant-design/pro-components';
import { request } from '../../api/client';
import type { RoleRespVO } from '../../api';
import { AppPageContainer } from '../../layouts/app-page-container';
import { usePermission } from '../../hooks/use-permission';
import { DataScopeForm } from './data-scope-form';
import { MenuAssignForm } from './menu-assign-form';
import { RoleForm } from './role-form';

// 001 T8：角色管理页（plan D8）——ProTable 分页列表（request 直调 T2 client
// wrapper，T4 数据分工：ProTable 管列表分页）；状态列为只读 Tag（角色无
// update-status 端点——后端 RoleController 无此路由，启停走编辑弹窗，不照抄
// T7 Switch 即时启停）；删除带二次确认（文案说明级联解除语义——后端
// processRoleDeleted 删 user_role+role_menu 绑定）；内置角色不拦 UI（官方
// 同款，操作时后端报错 toast 展示可读原因）。
// 成熟规范参照：芋道官方 system/role/index.vue（列集/操作列分发/权限指令）。
// 002 T006：AppPageContainer 包裹（FR-008）；操作列 <a onClick> → Button
// type="link"（jsx-a11y 三规则结构性消除；删除项红色语义经 danger prop
// 承载——antd 原生通道替代原 token.colorError 内联 style）。

/** 状态枚举（CommonStatusEnum：0=启用 1=停用）——只读 Tag 呈现 */
const STATUS_ENUM: Record<number, { text: string; status: string }> = {
  0: { text: '启用', status: 'Success' },
  1: { text: '停用', status: 'Default' },
};

/** 角色类型（RoleTypeEnum：1=系统内置 2=自定义） */
const TYPE_ENUM: Record<number, string> = {
  1: '系统内置',
  2: '自定义',
};

export function Component() {
  const actionRef = useRef<ActionType>(undefined);
  const { modal } = App.useApp();
  const { has } = usePermission();

  // 行操作弹窗状态：编辑（行数据）/菜单权限/数据权限
  const [roleFormOpen, setRoleFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<RoleRespVO | undefined>(
    undefined,
  );
  const [menuTarget, setMenuTarget] = useState<RoleRespVO | undefined>(
    undefined,
  );
  const [dataScopeTarget, setDataScopeTarget] = useState<
    RoleRespVO | undefined
  >(undefined);

  const openCreate = () => {
    setEditingRecord(undefined);
    setRoleFormOpen(true);
  };

  const handleDelete = async (record: RoleRespVO) => {
    const confirmed = await modal.confirm({
      title: '删除确认',
      content: `删除角色"${record.name}"将同时解除其与用户的绑定关系，确认删除吗？`,
      okText: '删除',
      okButtonProps: { danger: true },
    });
    if (!confirmed) {
      return;
    }
    // 内置角色后端拒绝（错误码 1002002003 toast 可读原因）；绑定用户时
    // 后端级联解除（processRoleDeleted 既有）
    await request(`/system/role/delete?id=${record.id}`, { method: 'DELETE' });
    actionRef.current?.reload();
  };

  const columns: ProColumns<RoleRespVO>[] = [
    { title: '角色编号', dataIndex: 'id', search: false, width: 90 },
    { title: '角色名称', dataIndex: 'name' },
    {
      title: '角色类型',
      dataIndex: 'type',
      search: false,
      width: 100,
      render: (_, record) => TYPE_ENUM[record.type] ?? String(record.type),
    },
    { title: '角色标识', dataIndex: 'code', ellipsis: true },
    { title: '显示顺序', dataIndex: 'sort', search: false, width: 90 },
    { title: '备注', dataIndex: 'remark', search: false, ellipsis: true },
    {
      title: '状态',
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: STATUS_ENUM,
      width: 80,
      render: (_, record) => (
        <Tag color={record.status === 0 ? 'success' : 'default'}>
          {STATUS_ENUM[record.status]?.text ?? String(record.status)}
        </Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      search: false,
      width: 170,
      // 契约标 date-time(string) 但后端实返毫秒数字（T7 实证同款口径）
      renderText: (value) =>
        value === undefined || value === null
          ? '-'
          : dayjs(Number(value)).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '操作',
      valueType: 'option',
      width: 260,
      render: (_, record) =>
        [
          has('system:role:update') && (
            <Button
              key="edit"
              type="link"
              size="small"
              onClick={() => {
                setEditingRecord(record);
                setRoleFormOpen(true);
              }}
            >
              修改
            </Button>
          ),
          has('system:permission:assign-role-menu') && (
            <Button
              key="assign-menu"
              type="link"
              size="small"
              onClick={() => setMenuTarget(record)}
            >
              菜单权限
            </Button>
          ),
          has('system:permission:assign-role-data-scope') && (
            <Button
              key="data-scope"
              type="link"
              size="small"
              onClick={() => setDataScopeTarget(record)}
            >
              数据权限
            </Button>
          ),
          has('system:role:delete') && (
            <Button
              key="delete"
              type="link"
              size="small"
              danger
              onClick={() => void handleDelete(record)}
            >
              删除
            </Button>
          ),
        ].filter(Boolean),
    },
  ];

  return (
    <AppPageContainer>
      <ProTable<RoleRespVO>
        rowKey="id"
        actionRef={actionRef}
        columns={columns}
        request={async (params) => {
          const data = await request<{ list: RoleRespVO[]; total: number }>(
            '/system/role/page',
            {
              params: {
                pageNo: params.current,
                pageSize: params.pageSize,
                name: params.name,
                code: params.code,
                status: params.status,
              },
            },
          );
          return {
            data: data.list,
            total: data.total,
            success: true,
          };
        }}
        toolBarRender={() =>
          [
            has('system:role:create') ? (
              <Button key="create" type="primary" onClick={openCreate}>
                新增角色
              </Button>
            ) : null,
          ].filter(Boolean)
        }
      />
      <RoleForm
        open={roleFormOpen}
        record={editingRecord}
        onOpenChange={setRoleFormOpen}
        onSuccess={() => actionRef.current?.reload()}
      />
      <MenuAssignForm
        target={menuTarget}
        onClose={() => setMenuTarget(undefined)}
        onSuccess={() => actionRef.current?.reload()}
      />
      <DataScopeForm
        target={dataScopeTarget}
        onClose={() => setDataScopeTarget(undefined)}
        onSuccess={() => actionRef.current?.reload()}
      />
    </AppPageContainer>
  );
}
