const vscode = require("vscode");

function activate(context) {
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      "buildButton.sidebar",
      {
        resolveWebviewView(view) {
          view.webview.options = { enableScripts: true };
          view.webview.html = getHtml();

          view.webview.onDidReceiveMessage((message) => {
            if (message.command === "runBuild") {
              vscode.commands.executeCommand("workbench.action.tasks.build");
            }
          });
        }
      }
    )
  );
}

function getHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      padding: 8px;
    }

    button {
      width: 100%;
      padding: 8px;
      border: none;
      border-radius: 2px;
      color: var(--vscode-button-foreground);
      background: var(--vscode-button-background);
      cursor: pointer;
      font: inherit;
    }

    button:hover {
      background: var(--vscode-button-hoverBackground);
    }
  </style>
</head>
<body>
  <button id="runBuild">Run Build Task</button>
  <script>
    const vscode = acquireVsCodeApi();
    document.getElementById("runBuild").addEventListener("click", () => {
      vscode.postMessage({ command: "runBuild" });
    });
  </script>
</body>
</html>`;
}

function deactivate() {}

module.exports = { activate, deactivate };

