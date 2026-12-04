import { vi, type Mock } from "vitest";
import assert from "assert";
import { mkdtemp, access, readdir, rm } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";
import {
  downloadAndExtractFromUrl,
  type TemplateSource,
} from "../../template/downloader";
import {
  mockFetchWithTarball,
  mockFetchWithoutBody,
  mockFetchError,
} from "../helpers/mockFetch";

describe("template/downloader", () => {
  describe("downloadAndExtractFromUrl", () => {
    let tempDir: string;

    beforeEach(async () => {
      // 一時ディレクトリを作成
      tempDir = await mkdtemp(join(tmpdir(), "plugin-init-test-"));
      // fetch APIをモック
      global.fetch = vi.fn();
    });

    afterEach(async () => {
      // 一時ディレクトリを削除
      await rm(tempDir, { recursive: true, force: true });
      vi.restoreAllMocks();
    });

    it("指定されたURLからテンプレートを正しくダウンロード・展開する（JavaScriptテンプレート）", async () => {
      await mockFetchWithTarball("javascript");

      const source: TemplateSource = {
        tarballUrl:
          "https://api.github.com/repos/kintone/cli-kintone/tarball/main",
        pathInTar: "plugin-templates/javascript",
      };

      await downloadAndExtractFromUrl({
        source,
        outputDir: tempDir,
      });

      // 期待されるファイルが展開されていることを確認
      const manifestExists = await access(join(tempDir, "manifest.json"))
        .then(() => true)
        .catch(() => false);
      const packageJsonExists = await access(join(tempDir, "package.json"))
        .then(() => true)
        .catch(() => false);
      const cssExists = await access(join(tempDir, "css"))
        .then(() => true)
        .catch(() => false);
      const jsExists = await access(join(tempDir, "js"))
        .then(() => true)
        .catch(() => false);
      const htmlExists = await access(join(tempDir, "html"))
        .then(() => true)
        .catch(() => false);
      const imageExists = await access(join(tempDir, "image"))
        .then(() => true)
        .catch(() => false);

      assert(manifestExists, "manifest.json should exist");
      assert(packageJsonExists, "package.json should exist");
      assert(cssExists, "css directory should exist");
      assert(jsExists, "js directory should exist");
      assert(htmlExists, "html directory should exist");
      assert(imageExists, "image directory should exist");
    });

    it("指定されたURLからテンプレートを正しくダウンロード・展開する（TypeScriptテンプレート）", async () => {
      await mockFetchWithTarball("typescript");

      const source: TemplateSource = {
        tarballUrl:
          "https://api.github.com/repos/kintone/cli-kintone/tarball/main",
        pathInTar: "plugin-templates/typescript",
      };

      await downloadAndExtractFromUrl({
        source,
        outputDir: tempDir,
      });

      // Verify expected files are extracted
      // TypeScript template has different structure from JavaScript: css/html/image are under plugin/ directory
      const manifestExists = await access(join(tempDir, "manifest.json"))
        .then(() => true)
        .catch(() => false);
      const packageJsonExists = await access(join(tempDir, "package.json"))
        .then(() => true)
        .catch(() => false);
      const srcExists = await access(join(tempDir, "src"))
        .then(() => true)
        .catch(() => false);
      const pluginCssExists = await access(join(tempDir, "plugin", "css"))
        .then(() => true)
        .catch(() => false);
      const pluginHtmlExists = await access(join(tempDir, "plugin", "html"))
        .then(() => true)
        .catch(() => false);
      const pluginImageExists = await access(join(tempDir, "plugin", "image"))
        .then(() => true)
        .catch(() => false);

      assert(manifestExists, "manifest.json should exist");
      assert(packageJsonExists, "package.json should exist");
      assert(srcExists, "src directory should exist");
      assert(pluginCssExists, "plugin/css directory should exist");
      assert(pluginHtmlExists, "plugin/html directory should exist");
      assert(pluginImageExists, "plugin/image directory should exist");
    });

    it("tarball に他のテンプレートがあっても、指定したテンプレートだけを展開する", async () => {
      await mockFetchWithTarball("javascript", "typescript");

      const source: TemplateSource = {
        tarballUrl:
          "https://api.github.com/repos/kintone/cli-kintone/tarball/main",
        pathInTar: "plugin-templates/typescript",
      };

      await downloadAndExtractFromUrl({
        source,
        outputDir: tempDir,
      });

      const entries = await readdir(tempDir);
      assert(entries.includes("src"), "src directory should exist");
      assert(entries.includes("plugin"), "plugin directory should exist");
      assert(
        !entries.includes("js"),
        "js directory of the JavaScript template should not exist",
      );
      assert(
        !entries.includes("javascript") && !entries.includes("typescript"),
        "template directories should be stripped",
      );
    });

    it("ダウンロード失敗時にエラーをスローする", async () => {
      mockFetchError();

      const source: TemplateSource = {
        tarballUrl:
          "https://api.github.com/repos/kintone/cli-kintone/tarball/main",
        pathInTar: "plugin-templates/javascript",
      };

      await assert.rejects(
        async () => {
          await downloadAndExtractFromUrl({
            source,
            outputDir: tempDir,
          });
        },
        {
          message: "Network error",
        },
      );
    });

    it("レスポンスに body が無い場合にエラーをスローする", async () => {
      mockFetchWithoutBody();

      const source: TemplateSource = {
        tarballUrl:
          "https://api.github.com/repos/kintone/cli-kintone/tarball/main",
        pathInTar: "plugin-templates/javascript",
      };

      await assert.rejects(
        async () => {
          await downloadAndExtractFromUrl({
            source,
            outputDir: tempDir,
          });
        },
        {
          message: "The template tarball response has no body",
        },
      );
    });

    it("GITHUB_TOKEN環境変数が設定されている場合、認証ヘッダーを使用する", async () => {
      process.env.GITHUB_TOKEN = "test-token";
      await mockFetchWithTarball("javascript");

      const source: TemplateSource = {
        tarballUrl:
          "https://api.github.com/repos/kintone/cli-kintone/tarball/main",
        pathInTar: "plugin-templates/javascript",
      };

      await downloadAndExtractFromUrl({
        source,
        outputDir: tempDir,
      });

      const calls = (global.fetch as Mock).mock.calls;
      const lastCall = calls[calls.length - 1];
      const options = lastCall[1] as RequestInit | undefined;
      const headers = options?.headers as Headers | undefined;

      expect(headers?.get("Authorization")).toBe("Bearer test-token");

      delete process.env.GITHUB_TOKEN;
    });
  });
});
