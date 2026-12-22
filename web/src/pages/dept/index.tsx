import { useMemo, useRef, useState } from 'react';
import type { Key } from 'react';
import dayjs from 'dayjs';
import { App, Button, Tag } from 'antd';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { ProTable } from '@ant-design/pro-components';
import useSwr from 'swr';
import { request } from '../../api/client';
import type { DeptRespVO, UserSimpleRespVO } from '../../api';
import { AppPageContainer } from '../../layouts/app-page-container';
import { usePermission } from '../../hooks/use-permission';
import { DeptForm } from './dept-form';

// 001 T9：部门管理页（plan D8——官方 system/dept/index.vue 同形态的 antd 等价物）。
// 树形展示=ProTable children 嵌套树行（官方 el-table 树行同型——部门多字段
// 实体的表格承载；与 tasks.md「Tree 组件」字面属有意偏差，用户拍板
// 2026-12-17，收敛检查登记）；建树前同父分组按 sort 升序（后端 Service 层
// getDeptList 已全局 sort 排序——DeptServiceImpl:229，前端分组排序为幂等
// 冗余的确定性保险，非「官方零处理」的有意差异——P2-2 复审核正）；受控展开
// （defaultExpandAllRows 仅初始计算、异步数据下失效——pro-components
// 维护者 issue #8980 分诊结论，复审 P3-1 标注不可验）。
// 批量删除=官方同款（rowSelection 多选 + delete-list 端点——超 tasks.md
// 字面范围，T8 数据权限纳入同款偏差登记）。
// 002 T006：AppPageContainer 包裹（FR-008）；操作列 <a onClick> → Button
// type="link"（jsx-a11y 三规则结构性消除；删除项红色语义经 danger prop
// 承载——antd 原生通道替代原 token.colorError 内联 style）。

/** 状态枚举（CommonStatusEnum：0=启用 1=停用）——Tag 呈现（T8 同款） */
const STATUS_ENUM: Record<number, { text: string; status: string }> = {
  0: { text: '启用', status: 'Success' },
  1: { text: '停用', status: 'Default' },
};

/** 树行节点（ProTable dataSource 直接消费 DeptRespVO，挂 children 嵌套） */
interface DeptRow extends DeptRespVO {
  id: number;
  children?: DeptRow[];
}

/**
 * 扁平部门列表 → 树行 dataSource（Map 单遍法——user-form buildDeptTree
 * 先例同构改造：同父分组内按 sort 升序 + 返回可展开父节点 key 全集）。
 * parentId=0 视为根（官方 handleTree 同口径）。id 契约标 optional（历史
 * 数据完整性由后端保证——list 端点恒返），以树行重声明收窄（TreeCheckNode
 * 无 id 的先例不存在，此处行数据 rowKey 消费必须有）。
 */
function buildDeptRows(list: DeptRespVO[]): {
  rows: DeptRow[];
  parentKeys: Key[];
} {
  const nodeMap = new Map<number, DeptRow>();
  const validNodes: DeptRow[] = [];
  for (const dept of list) {
    if (dept.id === undefined) {
      continue; // 防御：无 id 行无法进树（后端恒返，理论不可达）
    }
    const row: DeptRow = { ...dept, id: dept.id };
    nodeMap.set(dept.id, row);
    validNodes.push(row);
  }
  const childCount = new Map<number, number>();
  const roots: DeptRow[] = [];
  for (const node of validNodes) {
    const parent =
      node.parentId === undefined || node.parentId === 0
        ? undefined
        : nodeMap.get(node.parentId);
    if (parent === undefined) {
      roots.push(node);
    } else {
      parent.children = [...(parent.children ?? []), node];
      childCount.set(parent.id, (childCount.get(parent.id) ?? 0) + 1);
    }
  }
  const sortRows = (rows: DeptRow[]) => {
    rows.sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
    for (const row of rows) {
      if (row.children !== undefined) {
        sortRows(row.children);
      }
    }
  };
  sortRows(roots);
  return { rows: roots, parentKeys: [...childCount.keys()] };
}

export function Component() {
  const actionRef = useRef<ActionType>(undefined);
  const { modal } = App.useApp();
  const { has } = usePermission();

  // 列表数据自管（request 内建树+缓存）——受控展开需要树数据派生父节点
  // key 全集，故列表不走 SWR 而走 request 态（ProTable request 返回树行）
  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<DeptRespVO | undefined>(
    undefined,
  );

  // 负责人映射：user simple-list（官方同款客户端映射 nickname）
  const { data: userList } = useSwr<UserSimpleRespVO[]>(
    '/system/user/simple-list',
  );
  const userMap = useMemo(
    () => new Map((userList ?? []).map((user) => [user.id, user.nickname])),
    [userList],
  );

  // 受控展开：数据到达展开全部（用户拍板默认全展开——官方同款）；
  // 用户折叠后覆盖派生；筛选重查后重置回全展开
  const [userExpanded, setUserExpanded] = useState<Key[] | undefined>(
    undefined,
  );
  const [parentKeys, setParentKeys] = useState<Key[]>([]);
  const expandedRowKeys: Key[] = userExpanded ?? parentKeys;

  const columns: ProColumns<DeptRow>[] = [
    { title: '部门名称', dataIndex: 'name' },
    {
      title: '负责人',
      dataIndex: 'leaderUserId',
      search: false,
      width: 120,
      render: (_, record) => {
        if (record.leaderUserId === undefined) {
          return '-';
        }
        return userMap.get(record.leaderUserId) ?? '-';
      },
    },
    { title: '排序', dataIndex: 'sort', search: false, width: 80 },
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
      // 契约标 date-time(string) 但后端实返毫秒数字（T7/T8 实证同款口径）
      renderText: (value) =>
        value === undefined || value === null
          ? '-'
          : dayjs(Number(value)).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '操作',
      valueType: 'option',
      width: 160,
      render: (_, record) =>
        [
          has('system:dept:update') && (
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
          has('system:dept:delete') && (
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

  // 批量选择（树行多选 checkStrictly 默认 true 父子不联动——多选删除语义匹配）
  const [selectedRowKeys, setSelectedRowKeys] = useState<Key[]>([]);

  const handleDelete = async (record: DeptRow) => {
    const confirmed = await modal.confirm({
      title: '删除确认',
      content: `确认删除部门「${record.name}」吗？`,
      okText: '删除',
      okButtonProps: { danger: true },
    });
    if (!confirmed) {
      return;
    }
    // 含子部门后端拒绝（1002004003「存在子部门，无法删除」toast 可读原因）；
    // 绑定用户后端不拦（spec Edge Cases 口径）
    await request(`/system/dept/delete?id=${record.id}`, { method: 'DELETE' });
    actionRef.current?.reload();
  };

  const handleDeleteBatch = async () => {
    const confirmed = await modal.confirm({
      title: '批量删除确认',
      content: `确认删除选中的 ${selectedRowKeys.length} 个部门吗？`,
      okText: '删除',
      okButtonProps: { danger: true },
    });
    if (!confirmed) {
      return;
    }
    // 后端逐 id 校验子部门（任一含子级整体拒绝 deleteDeptList）+ 数据权限
    const ids = selectedRowKeys.map(String).join(',');
    await request(`/system/dept/delete-list?ids=${ids}`, {
      method: 'DELETE',
    });
    setSelectedRowKeys([]);
    actionRef.current?.reload();
  };

  return (
    <AppPageContainer>
      <ProTable<DeptRow>
        rowKey="id"
        actionRef={actionRef}
        columns={columns}
        pagination={false}
        rowSelection={
          has('system:dept:delete')
            ? {
                selectedRowKeys,
                onChange: (keys) => setSelectedRowKeys(keys),
              }
            : false
        }
        expandable={{
          expandedRowKeys,
          onExpandedRowsChange: (keys) => setUserExpanded([...keys]),
        }}
        request={async (params) => {
          const data = await request<DeptRespVO[]>('/system/dept/list', {
            params: {
              name: params.name,
              status: params.status,
            },
          });
          const { rows, parentKeys: parents } = buildDeptRows(data ?? []);
          // 新数据集重置用户折叠（树形重排后旧展开集不再有意义）
          setUserExpanded(undefined);
          setParentKeys(parents);
          return {
            data: rows,
            total: rows.length,
            success: true,
          };
        }}
        toolBarRender={() =>
          [
            has('system:dept:create') ? (
              <Button
                key="create"
                type="primary"
                onClick={() => {
                  setEditingRecord(undefined);
                  setFormOpen(true);
                }}
              >
                新增部门
              </Button>
            ) : null,
            <Button
              key="expand"
              onClick={() => {
                // 展开/折叠切换（官方同款交互）：当前全展开（含派生态）则收起，
                // 否则回到全展开
                const allExpanded = expandedRowKeys.length >= parentKeys.length;
                setUserExpanded(allExpanded ? [] : parentKeys);
              }}
            >
              展开/折叠
            </Button>,
            has('system:dept:delete') && selectedRowKeys.length > 0 ? (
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
      <DeptForm
        open={formOpen}
        record={editingRecord}
        onOpenChange={setFormOpen}
        onSuccess={() => actionRef.current?.reload()}
      />
    </AppPageContainer>
  );
}
