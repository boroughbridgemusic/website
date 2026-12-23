const vscode = require("vscode");

function activate(context) {
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider("buildButton.sidebar", {
      resolveWebviewView(view) {
        view.webview.options = { enableScripts: true };

        let tasks = [];

        const render = () => {
          view.webview.html = getHtml(tasks);
        };

        const refresh = async () => {
          try {
            const [fetchedTasks, configuredTasks] = await Promise.all([
              vscode.tasks.fetchTasks(),
              Promise.resolve(
                vscode.workspace.getConfiguration("tasks").get("tasks", []),
              ),
            ]);

            const hiddenNames = new Set(
              configuredTasks
                .filter((task) => task.hide === true)
                .map((task) => task.label || task.taskName)
                .filter(Boolean),
            );

            tasks = fetchedTasks.filter((task) => !hiddenNames.has(task.name));
            render();
          } catch (error) {
            view.webview.html = getHtml(
              [],
              `Could not load tasks: ${error.message}`,
            );
          }
        };

        view.webview.onDidReceiveMessage(async (message) => {
          if (message.command === "refresh") {
            await refresh();
          } else if (message.command === "runTask") {
            const task = tasks[message.index];
            if (task) {
              await vscode.tasks.executeTask(task);
            }
          }
        });

        render();
        void refresh();
      },
    }),
  );
}

function getHtml(tasks, errorMessage = "") {
  const buttons = tasks
    .map(
      (task, index) => `
    <button class="task" data-index="${index}">
      ${escapeHtml(task.name)}
    </button>
  `,
    )
    .join("");

  const content = errorMessage
    ? `<p>${escapeHtml(errorMessage)}</p>`
    : buttons || "<p>No tasks found.</p>";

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
      margin-bottom: 6px;
      padding: 8px;
      border: none;
      border-radius: 2px;
      color: var(--vscode-button-foreground);
      background: var(--vscode-button-background);
      cursor: pointer;
      font: inherit;
      text-align: left;
    }

    button:hover {
      background: var(--vscode-button-hoverBackground);
    }

    #refresh {
      color: var(--vscode-foreground);
      background: var(--vscode-button-secondaryBackground);
    }
  </style>
</head>
<body>
  <button id="refresh">Refresh tasks</button>
  ${content}
  <script>
    const vscode = acquireVsCodeApi();

    document.getElementById("refresh").addEventListener("click", () => {
      vscode.postMessage({ command: "refresh" });
    });

    document.querySelectorAll(".task").forEach((button) => {
      button.addEventListener("click", () => {
        vscode.postMessage({
          command: "runTask",
          index: Number(button.dataset.index)
        });
      });
    });
  </script>
</body>
</html>`;
}

function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
