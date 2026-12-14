package cn.iocoder.yudao.server;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.core.util.DefaultIndenter;
import com.fasterxml.jackson.core.util.DefaultPrettyPrinter;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/**
 * OpenAPI 契约黄金文件测试（specs/000-scaffolding T6 / plan A.3）。
 *
 * 通过 MockMvc 拉取 springdoc 生成的 OpenAPI spec（不监听端口、不部署服务实例），
 * 与仓库中的黄金文件 {@code server/docs/openapi.json} 比对，不一致即失败——
 * 保证契约变化以 diff 形式出现在 code review 中。
 *
 * 两种运行模式：
 * - 导出模式：{@code mvn test -Dtest=OpenApiSpecTest -Dopenapi.write=true}，重写黄金文件
 * - 断言模式（默认）：生成 spec 与黄金文件 pretty-diff，不一致即失败
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@AutoConfigureMockMvc
class OpenApiSpecTest {

    /**
     * 芋道注册了 GroupedOpenApi（all/system/infra）分组，springdoc 在存在分组时
     * 无参 /v3/api-docs 不返回全量 spec，须拉取 all 分组（pathsToMatch=/admin-api/** + /app-api/**）
     */
    private static final String API_DOCS_PATH = "/v3/api-docs/all";

    /**
     * 黄金文件路径：spec 契约载体（plan A.3，T9 gen:api 引用同一位置）。
     * 以测试类 class 位置锚定（jarmode/IDE/surefire 任意 cwd 下均指向 server/docs/），
     * 不依赖运行时 working directory（防在仓库外误建目录）
     */
    private static final Path GOLDEN_FILE = resolveGoldenFile();

    private static final String WRITE_MODE_PROPERTY = "openapi.write";

    @Autowired
    private MockMvc mockMvc;

    /**
     * 规范化 mapper：转 Map 后按键字母序序列化。
     * 注意：ORDER_MAP_ENTRIES_BY_KEYS 仅对 java.util.Map 序列化生效，
     * 对 JsonNode 树惰性——故 {@link #pretty} 先 treeToValue 转 Map 再序列化（真排序）。
     */
    private final ObjectMapper objectMapper = new ObjectMapper()
            .enable(SerializationFeature.INDENT_OUTPUT)
            .enable(SerializationFeature.ORDER_MAP_ENTRIES_BY_KEYS);

    @Test
    void specMatchesCheckedInFile() throws Exception {
        String current = pretty(fetchSpec());

        if (Boolean.getBoolean(WRITE_MODE_PROPERTY)) {
            // 导出模式：重写黄金文件
            Files.createDirectories(GOLDEN_FILE.getParent());
            Files.writeString(GOLDEN_FILE, current, StandardCharsets.UTF_8);
            return;
        }

        // 断言模式：与黄金文件比对（失败信息只含首个差异摘要，不倾倒全文）
        if (!Files.exists(GOLDEN_FILE)) {
            fail("黄金文件不存在：" + GOLDEN_FILE.toAbsolutePath()
                    + "（首次生成请运行：mvn test -Dtest=OpenApiSpecTest -Dopenapi.write=true）");
        }
        String expected = Files.readString(GOLDEN_FILE, StandardCharsets.UTF_8);
        if (!expected.equals(current)) {
            fail("OpenAPI spec 与黄金文件不一致（契约变更未同步，请运行导出模式重新生成并随代码提交）。" + firstDifference(expected, current));
        }
    }

    /**
     * T19① 三坑断言之 date-time（spec FR-003 子行 3 / plan C 坑 1 / ADR 002 决策 6）：
     * 遍历生成 spec 的所有 schema 节点，凡 format=date-time 者 type 恒为 string。
     * 依据 OpenAPI 官方规范 v3.0.3 §4.4（date-time 按 RFC 3339 §5.6 仅为 string 格式）——
     * 三端契约消费的统一前提：前端按 string 消费（zod 占位约定，frontend-web 规则）。
     * 校准对象：spec 中存量 date-time 节点（expiresTime/createTime 等多处）。
     */
    @Test
    void dateTimeFormatIsAlwaysString() throws Exception {
        JsonNode root = objectMapper.readTree(fetchSpec());
        int checked = walkDateTimeNodes(root);
        if (checked == 0) {
            fail("spec 中不存在任何 format=date-time 节点——断言失去校准对象（芋道 vendored 接口应含 createTime 等字段），请核查 springdoc 生成配置");
        }
    }

    /**
     * 递归遍历（对象与数组均下钻）：遇到含 format=date-time 的 map 断言其 type 为 string，
     * 返回检视过的 date-time 节点数（0 视为断言空转失败）。
     */
    private int walkDateTimeNodes(JsonNode node) {
        if (node.isObject()) {
            if (node.has("format") && "date-time".equals(node.path("format").asText())) {
                assertEquals(
                        "string",
                        node.path("type").asText(),
                        "format=date-time 的节点 type 恒为 string（OpenAPI 规范 §4.4）：\n" + node.toPrettyString());
                return 1;
            }
            int count = 0;
            for (JsonNode child : node) {
                count += walkDateTimeNodes(child);
            }
            return count;
        }
        if (node.isArray()) {
            int count = 0;
            for (JsonNode child : node) {
                count += walkDateTimeNodes(child);
            }
            return count;
        }
        return 0;
    }

    /**
     * T19② 三坑断言之 required 映射（plan C 坑 2 / ADR 002 决策 6）：
     * 校准对象 NotifyTemplateSendReqVO——正反两面齐备：
     * 正面：userId/userType（@NotNull）与 templateCode（@NotEmpty）均在 required 数组，
     * 且 templateCode 带 minLength:1（Bean Validation @NotEmpty 的映射痕迹）；
     * 反面：无任何校验注解的 templateParams 不得进入 required 数组。
     * 验证的是端到端契约如实反映校验语义（springdoc"契约即校验"主路径）。
     * 已知隔离局限：芋道 VO 惯例 Bean Validation 与 @Schema(REQUIRED) 双标，
     * 归因到单一引擎的隔离断言留给未来首个自建 VO（tasks.md 登记口径）。
     */
    @Test
    void requiredArrayMapping() throws Exception {
        JsonNode schema = objectMapper
                .readTree(fetchSpec())
                .path("components")
                .path("schemas")
                .path("NotifyTemplateSendReqVO");
        if (schema.isMissingNode()) {
            fail("components.schemas 中不存在 NotifyTemplateSendReqVO——校准对象缺失，请核查 springdoc 扫描范围");
        }
        // 正面：带校验注解的字段进入 required 数组
        JsonNode required = schema.path("required");
        assertTrue(required.isArray(), "NotifyTemplateSendReqVO 应有 required 数组");
        Set<String> requiredFields = new HashSet<>();
        for (JsonNode field : required) {
            requiredFields.add(field.asText());
        }
        assertEquals(Set.of("templateCode", "userId", "userType"), requiredFields, "required 数组应恰为三个带校验注解的字段");
        // 痕迹：@NotEmpty 在 string 字段上映射为 minLength:1（springdoc Bean Validation 集成行为）
        assertEquals(
                1,
                schema.path("properties").path("templateCode").path("minLength").asInt(),
                "templateCode 应带 minLength:1（@NotEmpty 映射痕迹）");
        // 反面：无校验注解的字段不得进入 required
        assertFalse(
                requiredFields.contains("templateParams"),
                "无校验注解的 templateParams 不得出现在 required 数组（放宽 required 语义=三端消费方误判必填）");
    }

    private String fetchSpec() throws Exception {
        return mockMvc.perform(get(API_DOCS_PATH).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString(StandardCharsets.UTF_8);
    }

    /**
     * 规范化：解析 JSON → 剥离 servers 段（springdoc 默认写入运行时地址，跨环境不稳定）
     * → 转 Map 按键字母序 pretty 序列化（schema 属性名源自反射扫描，原始顺序 JVM 间不稳定；
     * 键序排序消除该噪声，diff 仅反映契约语义变化）。缩进换行显式钉 LF——Jackson
     * DefaultIndenter 默认取 System.lineSeparator()（Windows 产 CRLF），黄金文件在
     * git 仓内恒为 LF（.gitattributes 规范化），不钉 LF 时 Windows 断言即第 1 行红
     * （T10 回归时揭出的 T6 平台耦合隐患，2026-12-14 修复）
     */
    private String pretty(String rawSpec) throws Exception {
        JsonNode root = objectMapper.readTree(rawSpec);
        ((ObjectNode) root).remove("servers");
        Map<?, ?> map = objectMapper.treeToValue(root, Map.class);
        return objectMapper
                .writer(new DefaultPrettyPrinter().withObjectIndenter(new DefaultIndenter("  ", "\n")))
                .writeValueAsString(map);
    }

    /**
     * 生成失败信息的 diff 摘要（首个差异行附近片段），完整差异看文件 diff
     */
    private static String firstDifference(String expected, String current) {
        String[] expectedLines = expected.split("\n", -1);
        String[] currentLines = current.split("\n", -1);
        int limit = Math.min(expectedLines.length, currentLines.length);
        for (int i = 0; i < limit; i++) {
            if (!expectedLines[i].equals(currentLines[i])) {
                return "\n黄金文件第 " + (i + 1) + " 行起不一致：\n  期望: " + expectedLines[i]
                        + "\n  实际: " + currentLines[i]
                        + "\n（后续差异请重新导出并对文件 diff 比对）";
            }
        }
        if (expectedLines.length != currentLines.length) {
            return "\n行数不一致：期望 " + expectedLines.length + " 行，实际 " + currentLines.length + " 行";
        }
        return "\n(无行级差异——疑似行尾/编码差异)";
    }

    /**
     * 从测试类 class 位置推导 server/docs/openapi.json：
     * class 位于 server/yudao-server/target/test-classes/…，上溯三级到 server/，
     * 与运行 cwd 无关（mvn/IDE/CI 均稳定）。JDK 21 运行时经 agent 附加时 class 位置可能异常，
     * 兜底返回 cwd 相对路径（保留原行为）。
     */
    private static Path resolveGoldenFile() {
        try {
            Path classLocation = Paths.get(OpenApiSpecTest.class
                    .getProtectionDomain()
                    .getCodeSource()
                    .getLocation()
                    .toURI());
            // classLocation = server/yudao-server/target/test-classes → 上溯三次到 server/
            Path serverDir = classLocation.getParent().getParent().getParent();
            return serverDir.resolve("docs").resolve("openapi.json");
        } catch (Exception e) {
            // 兜底：surefire 默认 cwd=模块根，../docs/ 亦指向 server/docs/
            return Paths.get("..", "docs", "openapi.json");
        }
    }
}
