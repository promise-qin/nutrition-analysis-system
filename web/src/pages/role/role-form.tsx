import { useState } from 'react';
import {
  ModalForm,
  ProFormDigit,
  ProFormSelect,
  ProFormText,
} from '@ant-design/pro-components';
import { request } from '../../api/client';
import type { RoleRespVO, RoleSaveReqVO } from '../../api';

// 001 T8：角色创建/编辑 ModalForm（plan D8——官方 RoleForm.vue 同形态）。
// 五字段 name/code/sort/status/remark，创建/编辑两态字段集完全相同
// （官方同款——无 T7 用户表单的编辑态字段差异陷阱）；编辑回显用
// ProTable 行数据（RoleRespVO 全量字段，省一次 get 请求）。
// 校验对齐契约 RoleSaveReqVO：required=[code,name,sort,status]，
// name/code 契约 maxLength 30/100。

export interface RoleFormValues {
  name?: string;
  code?: string;
  sort?: number;
  status?: number;
  remark?: string;
}

/** 编辑回显初始值：行数据 → 表单字段 */
function toFormValues(record: RoleRespVO | undefined): RoleFormValues {
  if (record === undefined) {
    return {};
  }
  return {
    name: record.name,
    code: record.code,
    sort: record.sort,
    status: record.status,
    remark: record.remark,
  };
}

const STATUS_OPTIONS = [
  { value: 0, label: '启用' },
  { value: 1, label: '停用' },
];

export function RoleForm({
  open,
  record,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  /** 编辑目标行数据（undefined = 创建态）——ProTable 行数据即 RoleRespVO 全量 */
  record: RoleRespVO | undefined;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const isEdit = record !== undefined;
  const [submitting, setSubmitting] = useState(false);

  const handleFinish = async (values: RoleFormValues) => {
    // 契约 RoleSaveReqVO 四字段 required（TS 层非可选——表单 rules 已保证
    // 必填字段存在，类型断言同 T5/T7 先例）；编辑态请求体含 id；
    // 后端对内置角色 update 双拒（错误 toast 走 client 层）
    const body = {
      id: record?.id,
      name: values.name,
      code: values.code,
      sort: values.sort,
      status: values.status,
      remark: values.remark,
    } as RoleSaveReqVO;
    setSubmitting(true);
    try {
      await request(isEdit ? '/system/role/update' : '/system/role/create', {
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
    <ModalForm<RoleFormValues>
      title={isEdit ? '修改角色' : '新增角色'}
      open={open}
      onOpenChange={onOpenChange}
      modalProps={{ destroyOnHidden: true, confirmLoading: submitting }}
      initialValues={toFormValues(record)}
      onFinish={handleFinish}
      width={480}
    >
      <ProFormText
        name="name"
        label="角色名称"
        placeholder="请输入角色名称"
        rules={[
          { required: true, message: '角色名称不能为空' },
          { max: 30, message: '角色名称长度不能超过 30 个字符' },
        ]}
      />
      <ProFormText
        name="code"
        label="角色标识"
        placeholder="请输入角色标识"
        rules={[
          { required: true, message: '角色标识不能为空' },
          { max: 100, message: '角色标识长度不能超过 100 个字符' },
        ]}
      />
      <ProFormDigit
        name="sort"
        label="显示顺序"
        placeholder="请输入显示顺序"
        min={0}
        rules={[{ required: true, message: '显示顺序不能为空' }]}
      />
      <ProFormSelect
        name="status"
        label="状态"
        placeholder="请选择状态"
        options={STATUS_OPTIONS}
        rules={[{ required: true, message: '状态不能为空' }]}
      />
      <ProFormText name="remark" label="备注" placeholder="请输入备注" />
    </ModalForm>
  );
}
