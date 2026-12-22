import { useRef, useState } from 'react';
import dayjs from 'dayjs';
import { App, Button, Tag } from 'antd';
import type { Key } from 'react';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { ProTable } from '@ant-design/pro-components';
import { request } from '../../api/client';
import type { TenantPackageRespVO } from '../../api';
import { AppPageContainer } from '../../layouts/app-page-container';
import { usePermission } from '../../hooks/use-permission';
import { TenantPackageForm } from './tenant-package-form';

// 001 T10：租户套餐管理页（plan D8——官方 system/tenantPackage/index.vue
// 同形态）。搜索为完全官方口径（用户拍板 2026-12-18）：套餐名/状态/备注/
// 创建时间范围——createTime 范围筛选为 T7-T9 未有的新模式（page 契约
// query 参数 createTime: string[] 数组，官方发 YYYY-MM-DD HH:mm:ss 对）。
// 批量删除纳入（用户拍板——T8/T9 转正先例+官方佐证 rowSelection+
// delete-list 端点；套餐被租户使用时后端整体拒绝 TENANT_PACKAGE_USED）。
// 成熟规范参照：芋道官方 tenantPackage/index.vue（列集/操作分发/权限指令）。
// 002 T006：AppPageContainer 包裹（FR-008）；操作列 <a onClick> → Button
// type="link"（jsx-a11y 三规则结构性消除；删除项红色语义经 danger prop
// 承载——antd 原生通道替代原 token.colorError 内联 style）。

/** 状态枚举（CommonStatusEnum：0=启用 1=停用）——Tag 呈现（T7-T9 同款） */
const STATUS_ENUM: Record<number, { text: string; status: string }> = {
  0: { text: '启用', status: 'Success' },
  1: { text: '停用', status: 'Default' },
};

export function Component() {
  const actionRef = useRef<ActionType>(undefined);
  const { modal } = App.useApp();
  const { has } = usePermission();

  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<
    TenantPackageRespVO | undefined
  >(undefined);

  // 批量选择（T9 同款：selectedRowKeys 受控 + onChange）
  const [selectedRowKeys, setSelectedRowKeys] = useState<Key[]>([]);

  const handleDelete = async (record: TenantPackageRespVO) => {
    const confirmed = await modal.confirm({
      title: '删除确认',
      content: `确认删除套餐「${record.name}」吗？被租户使用的套餐无法删除。`,
      okText: '删除',
      okButtonProps: { danger: true },
    });
    if (!confirmed) {
      return;
    }
    // 套餐被租户使用时后端拒绝（TENANT_PACKAGE_USED toast 可读原因）
    await request(`/system/tenant-package/delete?id=${record.id}`, {
      method: 'DELETE',
    });
    // 选择集残留已删行防护（复审 P2-3——T10 页两页同修）
    setSelectedRowKeys((keys) => keys.filter((k) => k !== record.id));
    actionRef.current?.reload();
  };

  const handleDeleteBatch = async () => {
    const confirmed = await modal.confirm({
      title: '批量删除确认',
      content: `确认删除选中的 ${selectedRowKeys.length} 个套餐吗？任一被租户使用将整体拒绝。`,
      okText: '删除',
      okButtonProps: { danger: true },
    });
    if (!confirmed) {
      return;
    }
    // 后端逐 id 校验使用中（任一在用整体拒绝 deleteTenantPackageList）
    const ids = selectedRowKeys.map(String).join(',');
    await request(`/system/tenant-package/delete-list?ids=${ids}`, {
      method: 'DELETE',
    });
    setSelectedRowKeys([]);
    actionRef.current?.reload();
  };

  const columns: ProColumns<TenantPackageRespVO>[] = [
    { title: '套餐编号', dataIndex: 'id', search: false, width: 90 },
    { title: '套餐名', dataIndex: 'name' },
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
    { title: '备注', dataIndex: 'remark', ellipsis: true },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      valueType: 'dateTimeRange',
      width: 170,
      // 契约标 date-time(string) 但后端实返毫秒数字（T7/T8/T9 实证同款口径）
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
          has('system:tenant-package:update') && (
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
          has('system:tenant-package:delete') && (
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
      <ProTable<TenantPackageRespVO>
        rowKey="id"
        actionRef={actionRef}
        columns={columns}
        rowSelection={
          has('system:tenant-package:delete')
            ? {
                selectedRowKeys,
                onChange: (keys) => setSelectedRowKeys(keys),
              }
            : false
        }
        request={async (params) => {
          const data = await request<{
            list: TenantPackageRespVO[];
            total: number;
          }>('/system/tenant-package/page', {
            params: {
              pageNo: params.current,
              pageSize: params.pageSize,
              name: params.name,
              status: params.status,
              remark: params.remark,
              // createTime 范围（完全官方口径）：ProTable dateTimeRange
              // 提交 [start, end] → query 数组参数（官方 YYYY-MM-DD
              // HH:mm:ss 对；数组序列化由 T2 client GET params 通道承载）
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
            has('system:tenant-package:create') ? (
              <Button
                key="create"
                type="primary"
                onClick={() => {
                  setEditingRecord(undefined);
                  setFormOpen(true);
                }}
              >
                新增套餐
              </Button>
            ) : null,
            has('system:tenant-package:delete') &&
            selectedRowKeys.length > 0 ? (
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
      <TenantPackageForm
        open={formOpen}
        record={editingRecord}
        onOpenChange={setFormOpen}
        onSuccess={() => actionRef.current?.reload()}
      />
    </AppPageContainer>
  );
}
