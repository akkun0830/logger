# @akkun/logger

TypeScript 製のシンプルなロガーライブラリです。
ブラウザ・Node.js どちらでも使えるコア部分と、ファイル出力や Express ミドルウェアを備えた Node.js 向け拡張を提供します。

## 特徴

- `debug` / `info` / `warn` / `error` の 4 レベル
- 最低出力レベル（`minLevel`）によるフィルタリング
- レベルごとに色分けされたコンソール出力
- 日付ごとのログファイル出力（Node.js のみ）
- Express 用リクエストロガー（Node.js のみ、`express` は任意の peer dependency）
- ESM 専用

## インストール

npm レジストリには公開しておらず、GitHub の `release` ブランチ（ビルド済み成果物）からインストールします。

```bash
# 版を固定する（推奨）
npm install github:akkun0830/logger#v1.0.0

# 常に最新のビルドを使う
npm install github:akkun0830/logger#release
```

`v1.0.0` の形のタグは版ごとに 1 つで、あとから動かしません。

## エントリポイント

| import パス          | 内容                         | 対象環境           |
| -------------------- | ---------------------------- | ------------------ |
| `@akkun/logger`      | `CoreLogger`、型定義         | ブラウザ / Node.js |
| `@akkun/logger/node` | `NodeLogger`、`createLogger` | Node.js            |

## 使い方

### コアロガー（環境非依存）

```ts
import { CoreLogger } from "@akkun/logger";

const logger = new CoreLogger({ minLevel: "info" });

logger.debug("これは出力されない");
logger.info("起動しました");
logger.warn("設定が見つかりません", { path: "./config.json" });
logger.error("処理に失敗しました", new Error("timeout"));
```

### Node.js ロガー（ファイル出力あり）

```ts
import { createLogger } from "@akkun/logger/node";

const logger = createLogger({
  minLevel: "debug",
  fileOutput: true,
  logDir: "./logs",
});

logger.info("サーバーを起動しました", { port: 3000 });
```

`fileOutput: true` のとき、`logDir` 配下に `YYYY-MM-DD.log` 形式のファイルへ追記されます。

- ファイル名の日付はローカル時刻基準です（ログ行のタイムスタンプと一致します）
- ディレクトリが存在しない場合は書き込み時に自動で作成されます（実行中に削除された場合も再作成されます）
- ファイルにはカラーコードを含まないプレーンテキストで書き込まれます
- ファイル書き込みは非同期ですが、内部で直列化されているため、ログを出した順番どおりに書き込まれます
- 書き込みに失敗した場合はコンソールにエラーを出力し、以降のログ出力は継続されます

### 終了前の書き込み待ち（`flush`）

ログメソッド（`info()` など）はファイル書き込みの完了を待たずに戻ります。
プロセス終了前など、書き込みの完了を保証したい場合は `flush()` を await してください。

```ts
logger.info("シャットダウンします");
await logger.flush(); // ここまでに出したログがすべてファイルへ書き込まれるまで待つ
process.exit(0);
```

`flush()` は呼び出した時点までに出力されたログが対象です。`flush()` の後に出したログは含まれません。

### Express ミドルウェア

```ts
import express from "express";
import { createLogger } from "@akkun/logger/node";

const app = express();
const logger = createLogger({ fileOutput: true });

app.use(logger.requestLogger());
```

レスポンス完了時に `METHOD URL STATUS 処理時間ms` を記録します。ステータスコードに応じてレベルが変わります。

| ステータス | レベル  |
| ---------- | ------- |
| 500 以上   | `error` |
| 400〜499   | `warn`  |
| それ以外   | `debug` |

## 設定（`LoggerConfig`）

| オプション   | 型         | デフォルト | 説明                                          |
| ------------ | ---------- | ---------- | --------------------------------------------- |
| `minLevel`   | `LogLevel` | `'debug'`  | これ以上のレベルのみ出力                      |
| `fileOutput` | `boolean`  | `false`    | ファイルへ出力するか（`NodeLogger` のみ有効） |
| `logDir`     | `string`   | `'./logs'` | ログファイルの出力先ディレクトリ              |

レベルの順序は `debug < info < warn < error` です。

## 出力フォーマット

```
[2026-11-29 22:41:00] [INFO ] サーバーを起動しました {"port":3000}
[2026-11-29 22:41:05] [ERROR] 処理に失敗しました Error: timeout
```

- 第 2 引数 `data` は `JSON.stringify` でシリアライズされます
- `Error` インスタンスは `名前: メッセージ` の形式で出力されます
- コンソールでは `error` は `console.error`、`warn` は `console.warn`、それ以外は `console.log` に出力されます

## API

### `CoreLogger`（`@akkun/logger`）

| メソッド                | 説明                 |
| ----------------------- | -------------------- |
| `debug(message, data?)` | `debug` レベルで出力 |
| `info(message, data?)`  | `info` レベルで出力  |
| `warn(message, data?)`  | `warn` レベルで出力  |
| `error(message, data?)` | `error` レベルで出力 |

### `NodeLogger`（`@akkun/logger/node`）

`CoreLogger` のメソッドに加えて以下を持ちます。

| メソッド                 | 説明                                               |
| ------------------------ | -------------------------------------------------- |
| `flush(): Promise<void>` | それまでに出力したログのファイル書き込み完了を待つ |
| `requestLogger()`        | Express 用のリクエストログミドルウェアを返す       |

`createLogger(config?)` は `new NodeLogger(config)` のショートハンドです。

## 型

```ts
type LogLevel = "debug" | "info" | "warn" | "error";

interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: Date;
  data?: unknown;
}

interface LoggerConfig {
  minLevel?: LogLevel;
  fileOutput?: boolean;
  logDir?: string;
}
```

## 開発

```bash
npm install
npm run build   # 型定義の生成 + esbuild でバンドル
npm run check   # 型チェックのみ
npm run dev     # tsx で watch 実行
```

## リリース

`main` ブランチへ push すると GitHub Actions（`.github/workflows/release.yml`）がビルドを行い、`dist/` と `package.json` と `README.md` だけを含む `release` ブランチを強制 push で更新します。

`package.json` の `version` に対応するタグ（`v<version>`）がまだ無い場合は、`release` ブランチのコミットにそのタグを付けます。既にあるタグは上書きしません。

### 版を上げる手順

1. `package.json` の `version` を上げます（`package-lock.json` も一緒に更新されます）

   ```bash
   npm version 1.1.0 --no-git-tag-version
   ```

2. 変更を `main` に入れます。タグはワークフローが付けるので、手元で作る必要はありません

`version` を上げないまま配布物（`dist/`、`package.json`）が変わった場合は、ワークフローのログに警告が出ます。
