# GitHub Pages 发布

这个项目已经准备好了 `docs/` 目录，可直接用于 GitHub Pages。

## 发布步骤

1. 在 GitHub 创建一个仓库，例如 `jowhon-temdeglel`。
2. 把本项目推送到 GitHub。
3. 打开仓库的 `Settings` → `Pages`。
4. `Build and deployment` 选择 `Deploy from a branch`。
5. Branch 选择 `main`，目录选择 `/docs`。
6. 保存后等待 GitHub Pages 构建完成。

下载按钮指向：

```text
docs/downloads/Jowhon-Temdeglel.dmg
```

如果重新打包了 app，需要把新的 DMG 覆盖到这个路径：

```bash
cp "build/Jowhon Temdeglel.dmg" docs/downloads/Jowhon-Temdeglel.dmg
```
