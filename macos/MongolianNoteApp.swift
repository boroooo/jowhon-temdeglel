import Cocoa
import UniformTypeIdentifiers
import WebKit

final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKScriptMessageHandler {
    private var window: NSWindow!
    private var webView: WKWebView!

    func applicationDidFinishLaunching(_ notification: Notification) {
        let configuration = WKWebViewConfiguration()
        configuration.preferences.javaScriptCanOpenWindowsAutomatically = true
        configuration.userContentController.add(self, name: "nativePrint")
        configuration.userContentController.add(self, name: "nativeOpenText")
        configuration.userContentController.add(self, name: "nativeSaveText")

        webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = self

        window = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 1180, height: 760),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )
        window.title = "Jowhon Temdeglel"
        window.center()
        window.minSize = NSSize(width: 900, height: 620)
        window.contentView = webView
        window.makeKeyAndOrderFront(nil)

        loadBundledEditor()
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        true
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        switch message.name {
        case "nativePrint":
            printCurrentDocument()
        case "nativeOpenText":
            openTextDocument()
        case "nativeSaveText":
            saveTextDocument(message.body as? String ?? "")
        default:
            break
        }
    }

    private func loadBundledEditor() {
        guard let resourceURL = Bundle.main.resourceURL else {
            showError("找不到应用资源目录。")
            return
        }

        let editorURL = resourceURL
            .appendingPathComponent("www", isDirectory: true)
            .appendingPathComponent("index.html")

        guard FileManager.default.fileExists(atPath: editorURL.path) else {
            showError("找不到 index.html。")
            return
        }

        webView.loadFileURL(editorURL, allowingReadAccessTo: resourceURL)
    }

    private func showError(_ message: String) {
        let alert = NSAlert()
        alert.messageText = "无法启动 Jowhon Temdeglel"
        alert.informativeText = message
        alert.alertStyle = .critical
        alert.runModal()
        NSApp.terminate(nil)
    }

    private func printCurrentDocument() {
        guard webView != nil else { return }

        let printInfo = NSPrintInfo.shared.copy() as! NSPrintInfo
        printInfo.horizontalPagination = .fit
        printInfo.verticalPagination = .automatic
        printInfo.isHorizontallyCentered = true
        printInfo.isVerticallyCentered = false

        let operation = webView.printOperation(with: printInfo)
        operation.showsPrintPanel = true
        operation.showsProgressPanel = true
        operation.run()
    }

    private func openTextDocument() {
        let panel = NSOpenPanel()
        panel.allowedContentTypes = [.plainText]
        panel.allowsMultipleSelection = false
        panel.canChooseDirectories = false

        panel.beginSheetModal(for: window) { [weak self] response in
            guard response == .OK, let url = panel.url else { return }

            do {
                let text = try String(contentsOf: url, encoding: .utf8)
                self?.sendTextToWebView(text)
            } catch {
                self?.showDocumentError("无法读取这个文本文件。")
            }
        }
    }

    private func saveTextDocument(_ text: String) {
        let panel = NSSavePanel()
        panel.nameFieldStringValue = "jowhon-temdeglel.txt"
        panel.allowedContentTypes = [.plainText]

        panel.beginSheetModal(for: window) { [weak self] response in
            guard response == .OK, let url = panel.url else { return }

            do {
                try text.write(to: url, atomically: true, encoding: .utf8)
            } catch {
                self?.showDocumentError("无法保存这个文本文件。")
            }
        }
    }

    private func sendTextToWebView(_ text: String) {
        guard
            let data = try? JSONSerialization.data(withJSONObject: [text]),
            let json = String(data: data, encoding: .utf8)
        else {
            showDocumentError("无法把文本发送到编辑器。")
            return
        }

        webView.evaluateJavaScript("window.receiveNativeText(\(json)[0])")
    }

    private func showDocumentError(_ message: String) {
        let alert = NSAlert()
        alert.messageText = "文件操作失败"
        alert.informativeText = message
        alert.alertStyle = .warning
        alert.beginSheetModal(for: window)
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.activate(ignoringOtherApps: true)
app.run()
