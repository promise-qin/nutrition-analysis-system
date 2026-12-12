package cn.iocoder.yudao.server;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * OpenAPI 契约黄金文件测试（specs/000-scaffolding T6 / plan A.3）。
 *
 * 通过 MockMvc 拉取 springdoc 生成的 OpenAPI spec（不监听端口、不部署服务实例），
 * 与仓库中的黄金文件 {@code docs/openapi.json} 比对，不一致即失败——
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
     * surefire 运行时 working directory 为模块根（server/yudao-server），故以 ../docs/ 锚定 server/docs/
     */
    private static final Path GOLDEN_FILE = Paths.get("..", "docs", "openapi.json");

    private static final String WRITE_MODE_PROPERTY = "openapi.write";

    @Autowired
    private MockMvc mockMvc;

    private final ObjectMapper objectMapper = new ObjectMapper()
            .enable(SerializationFeature.INDENT_OUTPUT)
            // 键序规范化：schema 属性名源自反射扫描（HashMap 迭代序），JVM 间不稳定——
            // 排序后保证黄金文件字节级确定（成熟实践：diff 仅反映契约语义变化）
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

        // 断言模式：与黄金文件比对
        assertTrue(Files.exists(GOLDEN_FILE),
                "黄金文件不存在：" + GOLDEN_FILE.toAbsolutePath()
                        + "（首次生成请运行：mvn test -Dtest=OpenApiSpecTest -Dopenapi.write=true）");
        String expected = Files.readString(GOLDEN_FILE, StandardCharsets.UTF_8);
        if (!expected.equals(current)) {
            assertEquals(firstDifference(expected, current), current,
                    "OpenAPI spec 与黄金文件不一致（契约变更未同步，请运行导出模式重新生成并随代码提交）");
        }
    }

    private String fetchSpec() throws Exception {
        return mockMvc.perform(get(API_DOCS_PATH).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
    }

    /**
     * 规范化：解析 JSON → 剥离 servers 段（springdoc 默认写入运行时地址，跨环境不稳定）→ pretty 序列化
     */
    private String pretty(String rawSpec) throws Exception {
        JsonNode root = objectMapper.readTree(rawSpec);
        ((ObjectNode) root).remove("servers");
        return objectMapper.writeValueAsString(root);
    }

    /** 生成失败信息的 diff 摘要（首个差异行附近片段），完整差异看文件 diff */
    private static String firstDifference(String expected, String current) {
        String[] expectedLines = expected.split("\n", -1);
        String[] currentLines = current.split("\n", -1);
        int limit = Math.min(expectedLines.length, currentLines.length);
        for (int i = 0; i < limit; i++) {
            if (!expectedLines[i].equals(currentLines[i])) {
                return "黄金文件第 " + (i + 1) + " 行起不一致：\n  期望: " + expectedLines[i]
                        + "\n  实际: " + currentLines[i] + "\n（后续差异请对文件运行导出模式比对）";
            }
        }
        if (expectedLines.length != currentLines.length) {
            return "行数不一致：期望 " + expectedLines.length + " 行，实际 " + currentLines.length + " 行";
        }
        return "(unreachable)";
    }

}
