package cn.iocoder.yudao.server;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

import cn.iocoder.yudao.framework.tenant.core.context.TenantContextHolder;
import cn.iocoder.yudao.module.system.controller.admin.dept.vo.dept.DeptSaveReqVO;
import cn.iocoder.yudao.module.system.dal.dataobject.dept.DeptDO;
import cn.iocoder.yudao.module.system.service.dept.DeptService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

/**
 * 部门负责人（leaderUserId）清空语义集成测试（plans/20261222-dept-leader-clear.md，拍板 B）。
 *
 * 复现的是 001 复审 P2-1 登记的缺陷：前端 Select allowClear 清空负责人 → JSON 键省略 →
 * 后端 null → MyBatis-Plus updateById 默认 FieldStrategy.NOT_NULL 过滤 null →
 * SET 子句不含 leader_user_id → 清空静默不生效（phone/email 经空串通道可清，三字段不一致）。
 *
 * 修复：DeptDO.leaderUserId 加 @TableField(updateStrategy = FieldStrategy.ALWAYS)
 * ——RFC 7386 null=清空语义对齐；上游同款先例 DictDataDO.cssClass；上游对 dept 场景
 * 搁置（Gitee I5TDYL / GitHub #990），属 vendored 本地补丁（UPSTREAM.md 登记）。
 *
 * 运行前置：docker compose 双容器（MySQL 13306 / Redis 16379）；本测试自带数据
 * （插入部门→设负责人→清空）并 @Transactional 回滚，不依赖库内既有数据。
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@Transactional
class DeptLeaderClearTest {

    /**
     * 芋道官方种子租户（system_tenant 表 id=1，sql/ 导入后恒存在）。
     */
    private static final Long SEED_TENANT_ID = 1L;

    @Autowired
    private DeptService deptService;

    @BeforeEach
    void setUpTenantContext() {
        // system_dept 为租户表：MyBatis-Plus 租户插件按 TenantContextHolder 追加 tenant_id 条件；
        // MockMvc 环境无 Web 过滤器注入，须测试内显式设置
        TenantContextHolder.setTenantId(SEED_TENANT_ID);
    }

    @AfterEach
    void clearTenantContext() {
        TenantContextHolder.clear();
    }

    /**
     * 核心断言：updateDept 传 leaderUserId=null（用户清空负责人的契约语义）后，
     * DB 中 leader_user_id 必须为 null（而非保持旧值——旧值保留即缺陷复现，本测试红态）。
     */
    @Test
    void updateDeptClearsLeaderUserIdWhenNull() {
        // 1. 准备：创建带负责人的部门（自造数据，回滚不落库）
        Long deptId = deptService.createDept(buildReqVO("清空语义测试部门-甲", 1024L));
        DeptDO created = deptService.getDept(deptId);
        assertNotNull(created);
        assertEquals(1024L, created.getLeaderUserId(), "前置：负责人初始已设置");

        // 2. 动作：清空负责人（leaderUserId=null——前端 allowClear 清空的等价语义）
        deptService.updateDept(buildReqVO("清空语义测试部门-甲", null).setId(deptId));

        // 3. 断言：DB 值应为 null（修复后；修复前此断言红——值保持 1024，即缺陷）
        DeptDO updated = deptService.getDept(deptId);
        assertNotNull(updated);
        assertNull(updated.getLeaderUserId(), "清空负责人后 DB 应为 null（MyBatis-Plus NOT_NULL 策略过滤即缺陷复现）");
    }

    /**
     * 反向断言：非 null 更新路径不受影响（ALWAYS 只放开 null，不改变非 null 语义）。
     */
    @Test
    void updateDeptUpdatesLeaderUserIdWhenNotNull() {
        Long deptId = deptService.createDept(buildReqVO("清空语义测试部门-乙", 1024L));
        deptService.updateDept(buildReqVO("清空语义测试部门-乙", 2048L).setId(deptId));
        assertEquals(2048L, deptService.getDept(deptId).getLeaderUserId(), "非 null 更新路径应正常生效");
    }

    /**
     * 构造合法 DeptSaveReqVO：name/sort/status 为契约必填（@NotBlank/@NotNull/@InEnum），
     * parentId 走 PARENT_ID_ROOT=0（validateParentDept 直接放行，无父部门依赖）。
     *
     * @param name 部门名称（测试内唯一化）
     * @param leaderUserId 负责人用户编号（null 即清空语义场景）
     * @return 可直接提交的合法请求 VO
     */
    private DeptSaveReqVO buildReqVO(String name, Long leaderUserId) {
        DeptSaveReqVO reqVO = new DeptSaveReqVO();
        reqVO.setParentId(0L);
        reqVO.setName(name);
        reqVO.setSort(0);
        reqVO.setLeaderUserId(leaderUserId);
        reqVO.setStatus(0);
        return reqVO;
    }
}
