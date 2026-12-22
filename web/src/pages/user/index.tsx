import { useRef, useState } from 'react';
import dayjs from 'dayjs';
import { App, Button, Switch } from 'antd';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { ProTable } from '@ant-design/pro-components';
import { request } from '../../api/client';
import type { UserRespVO } from '../../api';
import { AppPageContainer } from '../../layouts/app-page-container';
import { usePermission } from '../../hooks/use-permission';
import { AssignRoleForm } from './assign-role-form';
import { ResetPasswordForm } from './reset-password-form';
import { UserForm } from './user-form';

// 001 T7：用户管理页（plan D8）——ProTable 分页列表（request 直调 T2 client wrapper，
// T4 数据分工：ProTable 管列表分页）；启停（受控 Switch + 二次确认——React 受控天然
// 无需回滚，取消/失败时 checked 不变）；创建/编辑/重置密码/分配角色各独立弹窗。
// 成熟规范参照：芋道官方 system/user/index.vue（列集/状态 Switch 确认/操作列分发）。
// 002 T006：AppPageContainer 包裹（FR-008）；操作列 <a onClick> → Button
// type="link"（jsx-a11y 三规则结构性消除——锚点仅导航、按钮承载操作，
// jsx-a11y/Rome/MDN 官方一致口径）。

/** 状态枚举（CommonStatusEnum：0=启用 1=停用） */
const STATUS_ENUM: Record<number, { text: string; status: string }> = {
  0: { text: '启用', status: 'Success' },
  1: { text: '停用', status: 'Default' },
};

export function Component() {
  const actionRef = useRef<ActionType>(undefined);
  const { modal } = App.useApp();
  const { has } = usePermission();

  // 行操作弹窗状态：编辑（行数据）/重置密码/分配角色
  const [userFormOpen, setUserFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<UserRespVO | undefined>(
    undefined,
  );
  const [resetTarget, setResetTarget] = useState<UserRespVO | undefined>(
    undefined,
  );
  const [roleTarget, setRoleTarget] = useState<UserRespVO | undefined>(
    undefined,
  );

  const handleStatusChange = async (record: UserRespVO) => {
    // 目标状态取反（受控 Switch：checked=当前启用态，onChange 时点击意图为切换）
    const nextStatus = record.status === 0 ? 1 : 0;
    const text = nextStatus === 0 ? '启用' : '停用';
    const confirmed = await modal.confirm({
      title: '确认操作',
      content: `确认要${text}"${record.username}"用户吗？`,
    });
    if (!confirmed) {
      return; // 受控组件无需回滚（官方 Vue 版需手动翻转，React 天然免疫）
    }
    await request('/system/user/update-status', {
      method: 'PUT',
      body: { id: record.id, status: nextStatus },
    });
    actionRef.current?.reload();
  };

  const openCreate = () => {
    setEditingRecord(undefined);
    setUserFormOpen(true);
  };

  const columns: ProColumns<UserRespVO>[] = [
    { title: '用户编号', dataIndex: 'id', search: false, width: 90 },
    { title: '用户账号', dataIndex: 'username' },
    { title: '用户昵称', dataIndex: 'nickname', search: false },
    { title: '部门', dataIndex: 'deptName', search: false, ellipsis: true },
    { title: '手机号码', dataIndex: 'mobile', search: false, width: 130 },
    {
      title: '状态',
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: STATUS_ENUM,
      render: (_, record) => (
        <Switch
          checked={record.status === 0}
          disabled={!has('system:user:update')}
          onChange={() => void handleStatusChange(record)}
        />
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      search: false,
      width: 170,
      // 契约标 date-time(string) 但后端实际返回毫秒时间戳（数字——000 T19 断言
      // 是类型层恒 string，运行时数值与 date-time 的类型描述不符属上游序列化口径）。
      // 官方 dateFormatter 处理 dayjs 对象，数字需手动格式化（dayjs 可直接吃毫秒值）
      renderText: (value) =>
        value === undefined || value === null
          ? '-'
          : dayjs(Number(value)).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '操作',
      valueType: 'option',
      width: 220,
      render: (_, record) =>
        [
          has('system:user:update') && (
            <Button
              key="edit"
              type="link"
              size="small"
              onClick={() => {
                setEditingRecord(record);
                setUserFormOpen(true);
              }}
            >
              修改
            </Button>
          ),
          has('system:user:update-password') && (
            <Button
              key="reset-password"
              type="link"
              size="small"
              onClick={() => setResetTarget(record)}
            >
              重置密码
            </Button>
          ),
          has('system:permission:assign-user-role') && (
            <Button
              key="assign-role"
              type="link"
              size="small"
              onClick={() => setRoleTarget(record)}
            >
              分配角色
            </Button>
          ),
        ].filter(Boolean),
    },
  ];

  return (
    <AppPageContainer>
      <ProTable<UserRespVO>
        rowKey="id"
        actionRef={actionRef}
        columns={columns}
        request={async (params) => {
          const data = await request<{ list: UserRespVO[]; total: number }>(
            '/system/user/page',
            {
              params: {
                pageNo: params.current,
                pageSize: params.pageSize,
                username: params.username,
                mobile: params.mobile,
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
            has('system:user:create') ? (
              <Button key="create" type="primary" onClick={openCreate}>
                新增用户
              </Button>
            ) : null,
          ].filter(Boolean)
        }
      />
      <UserForm
        open={userFormOpen}
        record={editingRecord}
        onOpenChange={setUserFormOpen}
        onSuccess={() => actionRef.current?.reload()}
      />
      <ResetPasswordForm
        target={resetTarget}
        onClose={() => setResetTarget(undefined)}
        onSuccess={() => actionRef.current?.reload()}
      />
      <AssignRoleForm
        target={roleTarget}
        onClose={() => setRoleTarget(undefined)}
        onSuccess={() => actionRef.current?.reload()}
      />
    </AppPageContainer>
  );
}
