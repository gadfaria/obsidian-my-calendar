# My Calendar Plugin for Obsidian

An Obsidian plugin that adds a calendar to the right sidebar with task integration.

## How it Works

The plugin automatically detects tasks in your Markdown files that contain dates in the following formats:

- `- [ ] Task with date 📅 2025-10-09`
- `- [ ] Task with date 2025-10-09`
- `- [x] Completed task 📅 2025-10-09`

### Example "To Do.md" file:

```markdown
# To Do

## Inbox

- [ ] Return ticket to Brazil 📅 2025-10-15
- [ ] Amy documents to return to Brazil 📅 2025-10-20
- [x] MB vacation 📅 2025-10-08
- [ ] Pay fine 📅 2025-10-12
- [ ] Rent car October 📅 2025-10-10

## Projects

- [ ] Test1 📅 2025-10-09
- [ ] Test2 📅 2025-10-12
```

## Installation

### Step-by-Step Installation Guide

#### 1. Locate the plugins directory

First, you need to find where your Obsidian vault plugins are located:

- **Windows**: `<vault>\.obsidian\plugins\`
- **macOS**: `<vault>/.obsidian/plugins/`
- **Linux**: `<vault>/.obsidian/plugins/`

Where `<vault>` is your Obsidian vault directory.

#### 2. Create the plugin directory

In the plugins directory, create a new folder called `my-calendar`:

```bash
mkdir my-calendar
```

#### 3. Copy the files

Copy the following files to the `my-calendar` folder:

- `main.js` (compiled file)
- `manifest.json`
- `styles.css`

**Important**: You only need these 3 files for the plugin to work!

#### 4. Enable the plugin

1. Open Obsidian
2. Go to **Settings** (⚙️)
3. In the left sidebar, click on **Community plugins**
4. If necessary, enable **Developer mode**
5. Click **Reload plugins**
6. Find "My Calendar" in the list and enable it

#### 5. Verify installation

After enabling the plugin, you should see:

1. A new calendar icon (📅) in the toolbar
2. A new "Open Calendar Sidebar" command in the Command Palette (Ctrl/Cmd + P)
3. The calendar should automatically appear in the right sidebar

### Final file structure

```
<vault>/
└── .obsidian/
    └── plugins/
        └── my-calendar/
            ├── main.js
            ├── manifest.json
            └── styles.css
```

## License

MIT License

<h5 align="center">
  ☕ Code and Coffee
</h5>
