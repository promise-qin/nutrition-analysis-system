import { useMemo, useRef, useState } from 'react';
import dayjs from 'dayjs';
import { App, Button, Tag } from 'antd';
import type { Key } from 'react';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { ProTable } from '@ant-design/pro-components';
import useSwr from 'swr';
import { request } from '../../api/client';
import type { TenantPackageSimpleRespVO, TenantRespVO } from '../../api';
import { AppPageContainer } from '../../layouts/app-page-container';
import { usePermission } from '../../hooks/use-permission';
import { TenantForm } from './tenant-form';

// 001 T10：租户管理页（plan D8——官方 system/tenant/index.vue 同形态）。
// 搜索为完全官方口径（用户拍板 2026-12-18）：租户名/联系人/联系手机/
// 状态/创建时间范围（createTime: string[] query 数组——官方口径）。
// 批量删除纳入（用户拍板——T9 转正先例+官方佐证）。启停无专用端点
// （对比 T7 用户 update-status），走编辑表单 status radio（用户拍板——
// 官方与 T8 角色页同口径：操作列仅编辑/删除）。
// 列集对齐官方：套餐列 Tag 映射套餐名（packageId=0 显「系统租户」danger
// Tag——TenantDO.PACKAGE_ID_SYSTEM）；账号额度 Tag；绑定域名 Tag 循环；
// 系统租户编辑/删除由后端拒绝（validateUpdateTenant——TENANT_CAN_NOT_
// UPDATE_SYSTEM toast 可读原因，T8 内置角色同款不拦 UI 口径）。
// 成熟规范参照：芋道官方 tenant/index.vue。
// 002 T006：AppPageContainer 包裹（FR-008）；操作列 <a onClick> → Button
// type="link"（jsx-a11y 三规则结构性消除；删除项红色语义经 danger prop
// 承载——antd 原生通道替代原 token.colorError 内联 style）。

/** 状态枚举（CommonStatusEnum：0=启用 1=停用）——Tag 呈现（T7-T9 同款） */
const STATUS_ENUM: Record<number, { text: string; status: string }> = {
  0: { text: '启用', status: 'Success' },
  1: { text: '停用', status: 'Default' },
};

/** 系统租户套餐标记（TenantDO.PACKAGE_ID_SYSTEM=0——后端实锚） */
const PACKAGE_ID_SYSTEM = 0;

export function Component() {
  const actionRef = useRef<ActionType>(undefined);
  const { modal } = App.useApp();
  const { has } = usePermission();

  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<TenantRespVO | undefined>(
    undefined,
  );

  // 批量选择（T9 同款：selectedRowKeys 受控 + onChange）
  const [selectedRowKeys, setSelectedRowKeys] = useState<Key[]>([]);

  // 套餐映射：tenant-package simple-list（SWR 承载非分页数据——T4 数据
  // 分工；列格套餐名渲染用，官方同款客户端映射）
  const { data: packageList } = useSwr<TenantPackageSimpleRespVO[]>(
    '/system/tenant-package/get-simple-list',
  );
  const packageMap = useMemo(
    () =>
      new Map((packageList ?? []).map((pkg) => [pkg.id, pkg.name])) as Map<
        number,
        string
      >,
    [packageList],
  );

  const handleDelete = async (record: TenantRespVO) => {
    const confirmed = await modal.confirm({
      title: '删除确认',
      content: `确认删除租户「${record.name}」吗？`,
      okText: '删除',
      okButtonProps: { danger: true },
    });
    if (!confirmed) {
      return;
    }
    // 系统租户后端拒绝（TENANT_CAN_NOT_UPDATE_SYSTEM toast 可读原因）
    await request(`/system/tenant/delete?id=${record.id}`, {
      method: 'DELETE',
    });
    // 选择集残留已删行会污染后续批量删除（复审 P2-3：deleteTenantList
    // 逐 id 校验存在性，残留 id 触发 TENANT_NOT_EXISTS 整体拒绝）
    setSelectedRowKeys((keys) => keys.filter((k) => k !== record.id));
    actionRef.current?.reload();
  };

  const handleDeleteBatch = async () => {
    const confirmed = await modal.confirm({
      title: '批量删除确认',
      content: `确认删除选中的 ${selectedRowKeys.length} 个租户吗？任一为系统租户将整体拒绝。`,
      okText: '删除',
      okButtonProps: { danger: true },
    });
    if (!confirmed) {
      return;
    }
    // 后端逐 id 校验（任一系统租户整体拒绝 deleteTenantList）
    const ids = selectedRowKeys.map(String).join(',');
    await request(`/system/tenant/delete-list?ids=${ids}`, {
      method: 'DELETE',
    });
    setSelectedRowKeys([]);
    actionRef.current?.reload();
  };

  const columns: ProColumns<TenantRespVO>[] = [
    { title: '租户编号', dataIndex: 'id', search: false, width: 90 },
    { title: '租户名', dataIndex: 'name' },
    {
      title: '租户套餐',
      dataIndex: 'packageId',
      search: false,
      width: 120,
      render: (_, record) => {
        if (record.packageId === PACKAGE_ID_SYSTEM) {
          return <Tag color="error">系统租户</Tag>;
        }
        const name = packageMap.get(record.packageId ?? -1);
        return name !== undefined ? <Tag color="processing">{name}</Tag> : '-';
      },
    },
    { title: '联系人', dataIndex: 'contactName' },
    { title: '联系手机', dataIndex: 'contactMobile' },
    {
      title: '账号额度',
      dataIndex: 'accountCount',
      search: false,
      width: 90,
      render: (_, record) => <Tag>{record.accountCount}</Tag>,
    },
    {
      title: '过期时间',
      dataIndex: 'expireTime',
      search: false,
      width: 170,
      // 契约标 date-time(string) 但后端实返毫秒数字（T7 实证同款口径）
      renderText: (value) =>
        value === undefined || value === null
          ? '-'
          : dayjs(Number(value)).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '绑定域名',
      dataIndex: 'websites',
      search: false,
      width: 180,
      render: (_, record) => {
        if (
          record.websites === undefined ||
          record.websites === null ||
          record.websites.length === 0
        ) {
          return '-';
        }
        return (
          <>
            {record.websites.map((site) => (
              <Tag key={site}>{site}</Tag>
            ))}
          </>
        );
      },
    },
    {
      title: '租户状态',
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: STATUS_ENUM,
      width: 90,
      render: (_, record) => (
        <Tag color={record.status === 0 ? 'success' : 'default'}>
          {STATUS_ENUM[record.status]?.text ?? String(record.status)}
        </Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      valueType: 'dateTimeRange',
      width: 170,
      // 契约标 date-time(string) 但后端实返毫秒数字（T7-T9 实证同款口径）
      renderText: (value) =>
        value === undefined || value === null
          ? '-'
          : dayjs(Number(value)).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '操作',
      valueType: 'option',
      width: 130,
      render: (_, record) =>
        [
          has('system:tenant:update') && (
            <Button
              key="edit"
              type="link"
              size="small"
              onClick={() => {
                setEditingRecord(record);
                setFormOpen(true);
              }}
            >
              修改
            </Button>
          ),
          has('system:tenant:delete') && (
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
      <ProTable<TenantRespVO>
        rowKey="id"
        actionRef={actionRef}
        columns={columns}
        // 002 T006：FR-024 列集自然宽（1024px）超 PageContainer 后内容宽
        // （1280 视口下 936px）——scroll.x max-content 收进表格容器内部
        // 横滚（antd 官方口径），页级无横向滚动（SC-003）
        scroll={{ x: 'max-content' }}
        rowSelection={
          has('system:tenant:delete')
            ? {
                selectedRowKeys,
                onChange: (keys) => setSelectedRowKeys(keys),
              }
            : false
        }
        request={async (params) => {
          const data = await request<{
            list: TenantRespVO[];
            total: number;
          }>('/system/tenant/page', {
            params: {
              pageNo: params.current,
              pageSize: params.pageSize,
              name: params.name,
              contactName: params.contactName,
              contactMobile: params.contactMobile,
              status: params.status,
              // createTime 范围（完全官方口径）：ProTable dateTimeRange
              // 提交 [start, end] → query 数组参数（string[] 契约）
              createTime: params.createTime,
            },
          });
          return {
            data: data.list,
            total: data.total,
            success: true,
          };
        }}
        toolBarRender={() =>
          [
            has('system:tenant:create') ? (
              <Button
                key="create"
                type="primary"
                onClick={() => {
                  setEditingRecord(undefined);
                  setFormOpen(true);
                }}
              >
                新增租户
              </Button>
            ) : null,
            has('system:tenant:delete') && selectedRowKeys.length > 0 ? (
              <Button
                key="delete-batch"
                danger
                onClick={() => void handleDeleteBatch()}
              >
                批量删除
              </Button>
            ) : null,
          ].filter(Boolean)
        }
      />
      <TenantForm
        open={formOpen}
        record={editingRecord}
        onOpenChange={setFormOpen}
        onSuccess={() => actionRef.current?.reload()}
      />
    </AppPageContainer>
  );
}
