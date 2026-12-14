package cn.iocoder.yudao.server;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import cn.iocoder.yudao.framework.common.exception.ServiceException;
import cn.iocoder.yudao.module.infra.framework.file.core.utils.FilePathUtils;
import org.junit.jupiter.api.Test;

/**
 * isPathValid 控制字符拒绝测试（specs/000-scaffolding T17 / plan 风险 1）。
 *
 * 对应芋道 issue #1350（FTP CRLF 命令注入）：FilePathUtils#isPathValid 原实现拒绝
 * 绝对路径/反斜杠/\0/盘符/目录穿越，但未拒绝 ISO 控制字符（\r\n 等），含换行的
 * directory 参数可进入 FTP 控制命令造成注入。上游修复建议①即"isPathValid 拒绝
 * ISO 控制字符"——本测试先复现红（复现先行），补丁后转绿。
 *
 * isPathValid 为私方法，测试走公共入口（validateFileName/validatePath/
 * validateDirectory），断言其抛出 FILE_PATH_INVALID（1_001_003_003）——测行为不测实现。
 */
class IsPathValidTest {

    private static final int FILE_PATH_INVALID_CODE = 1_001_003_003;

    // ========== T17 目标行为：ISO 控制字符拒绝 ==========

    @Test
    void rejectCarriageReturnAndLineFeed() {
        // issue #1350 复现形态：directory 含 CRLF，可拼接出新的 FTP 命令行
        assertFileInvalid("a\r\nb.txt", "文件名含 CRLF");
        assertFileInvalid("dir\r", "目录含 CR");
        assertFileInvalid("a\n/b.txt", "路径含 LF");
        // issue #1350 载荷形态：x + CRLF + MKD victim.txt（注入一条 FTP 命令）
        assertFileInvalid("x\r\nMKD victim.txt", "路径含注入命令载荷形态");
    }

    @Test
    void rejectIsoControlCharacters() {
        // C0 区边界：\u0001（下边界，\u0000 已被原实现拒绝）至 \u001F 全部拒绝
        for (char c = '\u0001'; c <= '\u001f'; c++) {
            assertFileInvalid("prefix" + c + "suffix.txt", "C0 控制字符 \\u" + String.format("%04x", (int) c) + " 应被拒绝");
        }
        // DEL（\u007F）拒绝
        assertFileInvalid("del\u007f.txt", "DEL 控制字符应被拒绝");
        // C1 区（\u0080-\u009F，Character.isISOControl 官方语义全集）
        for (char c = '\u0080'; c <= '\u009f'; c++) {
            assertFileInvalid("prefix" + c + "suffix.txt", "C1 控制字符 \\u" + String.format("%04x", (int) c) + " 应被拒绝");
        }
    }

    @Test
    void allowSpaceAndPrintableCharacters() {
        // \u0020（空格）是 \u001F 的紧邻上界：非控制字符，须放行（边界防误伤）
        assertEquals("my file.txt", FilePathUtils.validateFileName("my file.txt"), "空格应放行");
        assertEquals(true, FilePathUtils.isDirectoryValid("my dir"), "目录空格应放行");
        assertDoesNotThrow(() -> FilePathUtils.validatePath("my dir/a.txt"), "路径空格应放行");
        // 中文等多字节可打印字符放行（防 Unicode 误伤）
        assertEquals("报告.pdf", FilePathUtils.validateFileName("报告.pdf"), "中文名应放行");
        assertDoesNotThrow(() -> FilePathUtils.validatePath("目录/报告.pdf"), "中文路径应放行");
    }

    // ========== 既有防线回归（补丁不得破坏原行为） ==========

    @Test
    void keepRejectingExistingInvalidForms() {
        // 绝对路径
        assertFileInvalid("/etc/passwd", "绝对路径应被拒绝");
        assertFileInvalid("\\etc\\passwd", "反斜杠路径应被拒绝");
        // 空字符
        assertFileInvalid("a\u0000b.txt", "空字符应被拒绝");
        // Windows 盘符
        assertFileInvalid("C:/test.jpg", "盘符路径应被拒绝");
        assertFileInvalid("C:\\test.jpg", "盘符反斜杠路径应被拒绝");
        // 目录穿越与空段
        assertFileInvalid("../secret.txt", "目录穿越应被拒绝");
        assertFileInvalid("a/../b.txt", "中段目录穿越应被拒绝");
        assertFileInvalid("a/./b.txt", "当前目录段应被拒绝");
        assertFileInvalid("a//b.txt", "空路径段应被拒绝");
        assertFileInvalid("a/b.txt/", "尾空段应被拒绝");
    }

    @Test
    void keepAcceptingValidPaths() {
        // 常规合法形态（validateFileName 不允许目录分隔符）
        assertEquals("avatar.png", FilePathUtils.validateFileName("avatar.png"), "普通文件名应放行");
        assertEquals("", FilePathUtils.validateFileName(""), "空文件名应原样返回（原行为）");
        // validateDirectory 允许空
        assertEquals(true, FilePathUtils.isDirectoryValid(""), "空目录应放行（原行为）");
        // validatePath 允许多级相对路径
        assertDoesNotThrow(() -> FilePathUtils.validatePath("2026/12/report.pdf"), "多级路径应放行");
        // validatePath 拒绝空串（原行为）
        ServiceException ex =
                assertThrows(ServiceException.class, () -> FilePathUtils.validatePath(""), "空路径应被 validatePath 拒绝");
        assertEquals(FILE_PATH_INVALID_CODE, ex.getCode(), "错误码应为 FILE_PATH_INVALID");
    }

    /**
     * 三入口同测：文件名/目录/路径三个公共入口对给定非法值都须拒绝
     * （目录走 isDirectoryValid 布尔语义，文件名与路径走异常语义）
     */
    private void assertFileInvalid(String value, String message) {
        ServiceException nameEx = assertThrows(
                ServiceException.class, () -> FilePathUtils.validateFileName(value), message + "（validateFileName）");
        assertEquals(FILE_PATH_INVALID_CODE, nameEx.getCode(), message + "（validateFileName 错误码）");
        ServiceException pathEx = assertThrows(
                ServiceException.class, () -> FilePathUtils.validatePath(value), message + "（validatePath）");
        assertEquals(FILE_PATH_INVALID_CODE, pathEx.getCode(), message + "（validatePath 错误码）");
        assertEquals(false, FilePathUtils.isDirectoryValid(value), message + "（isDirectoryValid）");
    }
}
