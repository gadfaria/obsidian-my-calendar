import {
  App,
  ItemView,
  Plugin,
  PluginSettingTab,
  Setting,
  WorkspaceLeaf,
  moment,
} from "obsidian";

interface MyCalendarSettings {
  defaultView: string;
}

const DEFAULT_SETTINGS: MyCalendarSettings = {
  defaultView: "calendar",
};

export const VIEW_TYPE_CALENDAR = "calendar-view";

export default class MyCalendarPlugin extends Plugin {
  settings: MyCalendarSettings;

  async onload() {
    await this.loadSettings();

    // Register the calendar view
    this.registerView(
      VIEW_TYPE_CALENDAR,
      (leaf) => new CalendarView(leaf, this)
    );

    // Add ribbon icon to toggle calendar view
    this.addRibbonIcon("calendar-days", "Calendar", (evt: MouseEvent) => {
      this.activateView();
    });

    // Add command to open calendar
    this.addCommand({
      id: "open-calendar-sidebar",
      name: "Open Calendar Sidebar",
      callback: () => {
        this.activateView();
      },
    });

    // This adds a settings tab so the user can configure various aspects of the plugin
    this.addSettingTab(new MyCalendarSettingTab(this.app, this));

    // Auto-open calendar on startup
    this.app.workspace.onLayoutReady(() => {
      this.activateView();
    });
  }

  onunload() {
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_CALENDAR);
  }

  async activateView() {
    const { workspace } = this.app;

    let leaf: WorkspaceLeaf | null = null;
    const leaves = workspace.getLeavesOfType(VIEW_TYPE_CALENDAR);

    if (leaves.length > 0) {
      // A leaf with our view already exists, use that
      leaf = leaves[0];
    } else {
      // Our view could not be found in the workspace, create a new leaf
      // in the right sidebar for it
      leaf = workspace.getRightLeaf(false);
      await leaf.setViewState({ type: VIEW_TYPE_CALENDAR, active: true });
    }

    // "Reveal" the leaf in case it is in a collapsed sidebar
    workspace.revealLeaf(leaf);
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }
}

class CalendarView extends ItemView {
  plugin: MyCalendarPlugin;
  private currentDate: moment.Moment;
  private tasks: Map<string, any[]> = new Map();

  constructor(leaf: WorkspaceLeaf, plugin: MyCalendarPlugin) {
    super(leaf);
    this.plugin = plugin;
    this.currentDate = moment();
  }

  getViewType() {
    return VIEW_TYPE_CALENDAR;
  }

  getDisplayText() {
    return "Calendar";
  }

  getIcon() {
    return "calendar-days";
  }

  async onOpen() {
    const container = this.containerEl.children[1];
    container.empty();
    container.addClass("calendar-sidebar-container");

    await this.loadTasks();
    this.renderCalendar();

    // Listen for file changes to update tasks
    this.registerEvent(
      this.app.vault.on("modify", () => {
        this.loadTasks().then(() => this.renderCalendar());
      })
    );
  }

  async onClose() {
    // Nothing to clean up.
  }

  private async loadTasks() {
    this.tasks.clear();
    const files = this.app.vault.getMarkdownFiles();

    for (const file of files) {
      const content = await this.app.vault.read(file);
      const tasks = this.extractTasksFromContent(content);

      for (const task of tasks) {
        if (task.date) {
          const dateKey = task.date.format("YYYY-MM-DD");
          if (!this.tasks.has(dateKey)) {
            this.tasks.set(dateKey, []);
          }
          this.tasks.get(dateKey)?.push({ ...task, file: file.name });
        }
      }
    }
  }

  private extractTasksFromContent(content: string): any[] {
    const tasks: any[] = [];
    const lines = content.split("\n");

    for (const line of lines) {
      // Match tasks with dates like "- [ ] Task name 📅 2025-10-09" or "- [ ] Task name 2025-10-09"
      const taskMatch = line.match(
        /^[\s]*-\s*\[([ x])\]\s*(.+?)(?:📅\s*(\d{4}-\d{2}-\d{2})|(\d{4}-\d{2}-\d{2}))/
      );

      if (taskMatch) {
        const isCompleted = taskMatch[1] === "x";
        const taskText = taskMatch[2].trim();
        const dateStr = taskMatch[3] || taskMatch[4];
        const date = moment(dateStr);

        if (date.isValid()) {
          tasks.push({
            text: taskText,
            completed: isCompleted,
            date: date,
            line: line,
          });
        }
      }
    }

    return tasks;
  }

  private renderCalendar() {
    const container = this.containerEl.children[1];
    container.empty();

    // Create calendar header
    const header = container.createDiv("calendar-header");

    const prevButton = header.createEl("button", {
      text: "‹",
      cls: "calendar-nav-button",
    });
    prevButton.onclick = () => {
      this.currentDate.subtract(1, "month");
      this.renderCalendar();
    };

    const monthYear = header.createEl("h2", {
      text: this.currentDate.format("MMM YYYY"),
      cls: "calendar-month-year",
    });

    const nextButton = header.createEl("button", {
      text: "›",
      cls: "calendar-nav-button",
    });
    nextButton.onclick = () => {
      this.currentDate.add(1, "month");
      this.renderCalendar();
    };

    const todayButton = header.createEl("button", {
      text: "TODAY",
      cls: "calendar-today-button",
    });
    todayButton.onclick = () => {
      this.currentDate = moment();
      this.renderCalendar();
    };

    // Create calendar grid
    const calendar = container.createDiv("calendar-grid");

    // Days of week header
    const daysOfWeek = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    const headerRow = calendar.createDiv("calendar-header-row");
    daysOfWeek.forEach((day) => {
      headerRow.createDiv({ text: day, cls: "calendar-day-header" });
    });

    // Get calendar data
    const startOfMonth = this.currentDate.clone().startOf("month");
    const endOfMonth = this.currentDate.clone().endOf("month");
    const startOfCalendar = startOfMonth.clone().startOf("week");
    const endOfCalendar = endOfMonth.clone().endOf("week");

    // Render calendar days
    const current = startOfCalendar.clone();
    while (current.isSameOrBefore(endOfCalendar)) {
      const week = calendar.createDiv("calendar-week");

      for (let i = 0; i < 7; i++) {
        const dayEl = week.createDiv("calendar-day");
        const dayNumber = dayEl.createDiv({
          text: current.format("D"),
          cls: "calendar-day-number",
        });

        // Add classes for styling
        if (!current.isSame(this.currentDate, "month")) {
          dayEl.addClass("calendar-day-other-month");
        }
        if (current.isSame(moment(), "day")) {
          dayEl.addClass("calendar-day-today");
        }

        // Check for tasks on this day
        const dateKey = current.format("YYYY-MM-DD");
        const dayTasks = this.tasks.get(dateKey) || [];

        if (dayTasks.length > 0) {
          const indicator = dayEl.createDiv("calendar-task-indicator");
          indicator.textContent = "•";
          
          // Check if all tasks are completed
          const allCompleted = dayTasks.every(task => task.completed);
          if (allCompleted) {
            indicator.addClass("calendar-task-indicator-completed");
          }
        }

        // Add click handler to show tasks - Clone the date to avoid closure issues
        const currentDay = current.clone();
        const currentDayTasks = [...dayTasks]; // Clone tasks array
        dayEl.onclick = () => {
          this.showTasksForDay(currentDay, currentDayTasks);
        };

        current.add(1, "day");
      }
    }

    // Create task view area
    const taskView = container.createDiv("calendar-task-view");
    taskView.style.display = "none";
  }

  private showTasksForDay(date: moment.Moment, tasks: any[]) {
    const container = this.containerEl.children[1];
    let taskView = container.querySelector(
      ".calendar-task-view"
    ) as HTMLElement;

    if (!taskView) {
      taskView = container.createDiv("calendar-task-view");
    }

    taskView.empty();
    taskView.style.display = "block";

    // Task view header
    const header = taskView.createDiv("task-view-header");
    header.createEl("h3", { text: date.format("MMMM D, YYYY") });

    const closeButton = header.createEl("button", {
      text: "×",
      cls: "task-view-close",
    });
    closeButton.onclick = () => {
      taskView.style.display = "none";
    };

    // Task list
    if (tasks.length === 0) {
      taskView.createEl("p", {
        text: "No tasks for this day",
        cls: "no-tasks",
      });
    } else {
      const taskList = taskView.createDiv("task-list");

      tasks.forEach((task) => {
        const taskItem = taskList.createDiv("task-item");
        if (task.completed) {
          taskItem.addClass("task-completed");
        }

        const checkbox = taskItem.createEl("input", { type: "checkbox" });
        checkbox.checked = task.completed;
        checkbox.onchange = () => {
          // Here you could implement task completion toggle
          console.log("Task completion toggled:", task.text);
        };

        taskItem.createSpan({ text: task.text, cls: "task-text" });
        taskItem.createSpan({ text: `(${task.file})`, cls: "task-file" });
      });
    }
  }
}

class MyCalendarSettingTab extends PluginSettingTab {
  plugin: MyCalendarPlugin;

  constructor(app: App, plugin: MyCalendarPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;

    containerEl.empty();

    containerEl.createEl("h2", { text: "My Calendar Settings" });

    new Setting(containerEl)
      .setName("Default view")
      .setDesc("Choose the default view for the calendar")
      .addText((text) =>
        text
          .setPlaceholder("calendar")
          .setValue(this.plugin.settings.defaultView)
          .onChange(async (value) => {
            this.plugin.settings.defaultView = value;
            await this.plugin.saveSettings();
          })
      );
  }
}
