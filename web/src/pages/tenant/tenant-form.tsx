import { useEffect, useState } from 'react';
import dayjs, { type Dayjs } from 'dayjs';
import {
  App,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Radio,
  Select,
} from 'antd';
import useSwr from 'swr';
import { request } from '../../api/client';
import type {
  TenantPackageSimpleRespVO,
  TenantRespVO,
  TenantSaveReqVO,
} from '../../api';

// 001 T10：租户创建/编辑弹窗（plan D8——官方 tenant/TenantForm.vue 同形态）。
// 关键口径（源码实锚，2026-12-18 调研）：
// ① username/password 仅创建态渲染（官方 v-if 卸载同构；后端
//    TenantSaveReqVO.isUsernameValid() @AssertTrue：id≠null 完全不校验——
//    T7 编辑态同型坑提前排除；条件卸载非 antd Form.Item hidden——hidden
//    仍注册仍校验，T7 P1 实证）
// ② expireTime 提交毫秒时间戳（官方 value-format="x" 等价物 dayjs.valueOf()
//    ——后端 TimestampLocalDateTimeDeserializer 接受数字；契约标
//    date-time(string) 属 T19 schema 噪声家族，见 api/index.ts 注释）
// ③ websites 域名数组：Select mode="tags"（官方 el-input-tag 的 antd
//    等价物——回车添加，本仓选型无官方 antd 先例）
// ④ 编辑回显走 getTenant(id) 全量（官方口径——行数据即全量但取 get 统一）
// ⑤ 前端校验对齐后端注解：username ^[a-zA-Z0-9]{4,30}$、password 4-16 位
// ⑥ 增强项（官方无此提示，本仓加）：编辑态换套餐确认——套餐变更将重算
//    该租户全部角色权限（后端 updateTenantRoleMenu:194-215 级联实锚）

interface TenantFormValues {
  name?: string;
  packageId?: number;
  contactName?: string;
  contactMobile?: string;
  accountCount?: number;
  expireTime?: Dayjs;
  websites?: string[];
  status?: number;
  username?: string;
  password?: string;
}

/** 状态选项（CommonStatusEnum：0=启用 1=停用） */
const STATUS_OPTIONS = [
  { value: 0, label: '启用' },
  { value: 1, label: '停用' },
];

export function TenantForm({
  open,
  record,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  /** 编辑目标行数据（undefined = 创建态） */
  record: TenantRespVO | undefined;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}) {
  const { message, modal } = App.useApp();
  const isEdit = record !== undefined;
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm<TenantFormValues>();

  // 套餐下拉：tenant-package get-simple-list（SWR 承载非分页数据——T4
  // 数据分工）；该端点只回启用套餐（TenantPackageController:86 注释
  // 「只包含被开启的租户套餐」+ getTenantPackageListByStatus(ENABLE) 源码
  // 实锚）——停用套餐不可选；编辑绑定停用套餐的租户时 packageId 不在
  // options，Select 呈现裸 id 且提交会被后端 validTenantPackage 拒绝，
  // 属既有语义非本页缺陷（T8 内置角色同款不拦 UI 口径）
  const { data: packageList } = useSwr<TenantPackageSimpleRespVO[]>(
    open ? '/system/tenant-package/get-simple-list' : null,
  );

  // 编辑回显：getTenant(id) 全量（官方口径）
  useEffect(() => {
    if (!open || !isEdit || record?.id === undefined) {
      return;
    }
    let cancelled = false;
    const load = async () => {
      try {
        const detail = await request<TenantRespVO>('/system/tenant/get', {
          params: { id: record.id },
        });
        if (!cancelled) {
          form.setFieldsValue({
            name: detail.name,
            packageId: detail.packageId,
            contactName: detail.contactName,
            contactMobile: detail.contactMobile,
            accountCount: detail.accountCount,
            expireTime:
              detail.expireTime === undefined || detail.expireTime === null
                ? undefined
                : dayjs(Number(detail.expireTime)),
            websites: detail.websites ?? [],
            status: detail.status,
          });
        }
      } catch {
        // 加载失败：toast 已由 client 层报；弹窗停留用户可取消
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [open, isEdit, record?.id, form]);

  // 创建态初始值（ModalForm destroyOnHidden 卸载重置——此处 Modal 独立
  // 实现，open 切换时重置表单）
  useEffect(() => {
    if (open && !isEdit) {
      form.resetFields();
    }
  }, [open, isEdit, form]);

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      form.resetFields();
    }
    onOpenChange(next);
  };

  const handleFinish = async () => {
    const values = await form.validateFields();
    setSubmitting(true);
    try {
      // expireTime 提交毫秒数字：契约生成类型标 string 属 T19 schema 噪声
      // 家族（后端 TimestampLocalDateTimeDeserializer 实际接受毫秒数字——
      // 官方前端 value-format="x" 同口径，见 api/index.ts T10 注释）；
      // unknown 中转断言与 T7 username 回填同款手法
      const body = {
        id: record?.id,
        name: values.name,
        packageId: values.packageId,
        contactName: values.contactName,
        contactMobile: values.contactMobile,
        accountCount: values.accountCount,
        expireTime: values.expireTime?.valueOf(),
        websites: values.websites,
        status: values.status,
        // 仅创建态发送（编辑态字段已卸载，undefined 经 JSON.stringify
        // 省略——后端编辑不校验）
        username: values.username,
        password: values.password,
      } as unknown as TenantSaveReqVO;

      // 换套餐确认（编辑态增强）：套餐变更将重算该租户全部角色权限
      if (
        isEdit &&
        record?.packageId !== undefined &&
        values.packageId !== record.packageId
      ) {
        const confirmed = await modal.confirm({
          title: '套餐变更确认',
          content:
            '套餐变更后，该租户所有角色的菜单权限将按新套餐重算（自定义角色超出套餐的权限会被移除）。确认提交吗？',
          okText: '确认变更',
        });
        if (!confirmed) {
          return;
        }
      }

      await request(
        isEdit ? '/system/tenant/update' : '/system/tenant/create',
        {
          method: isEdit ? 'PUT' : 'POST',
          body,
        },
      );
      message.success(isEdit ? '修改成功' : '新增成功');
      onSuccess();
      handleOpenChange(false);
    } catch {
      // 错误 toast 已由 client 层统一呈现；弹窗停留可重试
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={isEdit ? '修改租户' : '新增租户'}
      open={open}
      onOk={() => void handleFinish()}
      onCancel={() => handleOpenChange(false)}
      confirmLoading={submitting}
      width={560}
      destroyOnHidden
    >
      <Form
        form={form}
        labelCol={{ span: 5 }}
        style={{ marginTop: 16 }}
        initialValues={{ status: 0, websites: [] }}
      >
        <Form.Item
          name="name"
          label="租户名"
          rules={[
            { required: true, message: '租户名不能为空' },
            { max: 30, message: '租户名长度不能超过 30 个字符' },
          ]}
        >
          <Input placeholder="请输入租户名" maxLength={30} />
        </Form.Item>
        <Form.Item
          name="packageId"
          label="租户套餐"
          rules={[{ required: true, message: '租户套餐不能为空' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="请选择租户套餐"
            options={(packageList ?? []).map((pkg) => ({
              value: pkg.id,
              label: pkg.name,
            }))}
          />
        </Form.Item>
        <Form.Item
          name="contactName"
          label="联系人"
          rules={[{ required: true, message: '联系人不能为空' }]}
        >
          <Input placeholder="请输入联系人" maxLength={30} />
        </Form.Item>
        <Form.Item
          name="contactMobile"
          label="联系手机"
          rules={[
            { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的联系手机' },
          ]}
        >
          <Input placeholder="请输入联系手机" maxLength={11} />
        </Form.Item>
        {isEdit ? null : (
          <>
            <Form.Item
              name="username"
              label="用户账号"
              rules={[
                { required: true, message: '用户账号不能为空' },
                {
                  pattern: /^[a-zA-Z0-9]{4,30}$/,
                  message: '用户账号由 4-30 位数字、字母组成',
                },
              ]}
            >
              <Input placeholder="租户管理员账号" maxLength={30} />
            </Form.Item>
            <Form.Item
              name="password"
              label="用户密码"
              rules={[
                { required: true, message: '用户密码不能为空' },
                { min: 4, max: 16, message: '密码长度为 4-16 位' },
              ]}
            >
              <Input.Password placeholder="租户管理员密码" maxLength={16} />
            </Form.Item>
          </>
        )}
        <Form.Item
          name="accountCount"
          label="账号额度"
          rules={[{ required: true, message: '账号额度不能为空' }]}
        >
          <InputNumber
            min={0}
            precision={0}
            placeholder="请输入账号额度"
            style={{ width: '100%' }}
          />
        </Form.Item>
        <Form.Item
          name="expireTime"
          label="过期时间"
          rules={[{ required: true, message: '过期时间不能为空' }]}
        >
          <DatePicker style={{ width: '100%' }} placeholder="请选择过期时间" />
        </Form.Item>
        <Form.Item name="websites" label="绑定域名">
          <Select
            mode="tags"
            placeholder="输入域名后回车添加"
            open={false}
            tokenSeparators={[',', ' ']}
          />
        </Form.Item>
        <Form.Item
          name="status"
          label="租户状态"
          rules={[{ required: true, message: '租户状态不能为空' }]}
        >
          <Radio.Group
            options={STATUS_OPTIONS}
            optionType="button"
            buttonStyle="solid"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
