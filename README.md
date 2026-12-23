# 叙页 Narrative Deck

面向项目汇报者的 Anna 应用。粘贴笔记或导入 TXT / Markdown，指定听众与篇幅，得到一份可修改的 16:9 演示稿。可直接放映，也可以下载带演讲者备注的 PowerPoint。

- 开发者标识 `@xxiiiixx/narrative-deck`
- 运行环境 [Anna staging](https://staging.anna.partners)
- **免费体验** 打开示例，选择「编辑此页」，修改文字，切换主题后点「导出 PPTX」，在弹窗中下载。放映时按方向键翻页，Esc 退出。
- **使用模型** 在 Anna 内选「填入示例」或输入材料，选 4、6、8 页，点「用 Anna 生成演示稿」。单页改写保留版式，可撤销。

## 运行和测试

需要 Node.js 22+、npm、uvx 和 Chromium。首次启动本地开发服务器时，uvx 会下载 Anna 的 Python 运行环境。默认启动不调用模型。

```sh
npm ci
npm run build
npm run dev
# 另一个终端
CHROME=/usr/bin/chromium npm test
```

构建脚本复制 PptxGenJS 浏览器包和许可文件到 bundle，然后用官方 CLI 验证清单。提交中忽略生成的 vendor 文件。Chromium 测试使用模拟 SDK，覆盖生成、单页改写、异常响应、撤销、插页、移动、删除、换色、放映、草稿恢复和文件下载。可设置 OUTPUT 指定保存测试 PPTX 的路径。

在已开通开发者权限的账号下连接 staging，先运行构建，再执行以下命令。将代码用于自己的应用时请修改 app.json 中的身份信息。

```sh
npx anna-app login --host https://staging.anna.partners
npx anna-app apps push
```

在开发者控制台的版本管理中安装工作草稿，从桌面打开。首次发布需创建版本、提交审核并获准上架。参见 [Anna 开发文档](https://staging.anna.partners/developers)。

## 设计与数据

- bundle/app.js 通过 AnnaAppRuntime.connect 接入平台。每次主动生成或改写只调用一次 llm.complete，关闭思考，无自动重试。整套生成发送材料和听众，改写只发送本页和修改要求。返回内容经过页数、字段和长度检查，失败保留原稿。AI 可能产生不准确内容，请核实后使用。
- bundle/render.js 在 960 × 540 点画布上描述四种版式。预览和 PPTX 共用坐标，文字、矩形、圆形分别输出为原生对象。不同系统的字体与自动折行可能略有差异。
- Anna storage 保存当前一份草稿，包含页面和配色。新稿替换前稿，最近 25 步撤销记录只存在当前窗口。独立浏览器预览使用 localStorage，无法调用模型。导出完全在浏览器内完成。
- 最多输入 6000 字，每页至多三条要点，手动增至 16 页。没有额外的模型密钥、外部 CDN 或图片生成调用。

## staging 实测

在 Anna 桌面安装工作草稿，输入社区图书馆周三夜读试点材料并选择 4 页。一次真实请求返回 657 tokens，生成了封面、原因、执行步骤和志愿者招募页，保留了四周、晚上九点、两名志愿者等约束，并成功保存草稿。tokens 是模型返回的计数，不能直接等同于平台额度。
