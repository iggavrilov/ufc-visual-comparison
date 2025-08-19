
# Visual Regression Testing with BackstopJS

This guide provides instructions on how to use the BackstopJS setup to perform visual regression testing on a list of URLs provided in a `urls.txt` file. The results are saved by day, allowing for easy review and re-testing as needed.

## Prerequisites

1. **Node.js** and **Yarn** (or **npm**) should be installed on your machine.
2. Ensure you have the necessary permissions to run scripts on your machine.

## Setup Instructions

### 1. Prepare the URLs

- Create a `urls.txt` file in the root directory of the project.
- List each URL you want to test on a new line.
- Do **not** include `?disableAnimations` in the URLs; it will be added automatically by the script.

Example `urls.txt`:

```txt
http://ufc.com
https://www.ufc.com/events
```

### 2. Generate the Backstop Configuration

Run the following command to generate the `backstop.json` configuration file:

```bash
yarn node generate-backstop-config.js
```

This command will:
- Read URLs from `urls.txt`.
- Automatically append `?disableAnimations` to each URL.
- Save the configuration in `backstop.json`.
- Set up directories to save results by date.

### 3. Capture Baseline Images

To capture baseline images for the first time, run:

```bash
backstop reference
```

This will save the baseline images in a date-specific folder inside the `backstop_data` directory.

### 4. Run Visual Regression Tests

To run the visual regression tests and compare against the baseline images, run:

```bash
backstop test
```

The results, including any differences, will be saved in the date-specific `backstop_data` folder.

### 5. View Test Results

After running the tests, an HTML report will be generated. You can open the report to review the visual differences by running:

```bash
open backstop_data/YYYY-MM-DD/html_report/index.html
```

Replace `YYYY-MM-DD` with the specific date folder you want to view.

### 6. Re-run Tests for Specific Dates

If you need to re-run tests for a specific date, ensure that the `backstop.json` paths point to the correct date folder. This can be done by manually editing the `backstop.json` file to use a previous date's bitmaps for testing.

## Notes

- **Pixel Deviation Tolerance**: The system allows a 0.1% pixel difference before flagging a mismatch. This helps ignore minor, insignificant visual changes.
- **Daily Results**: All results are stored by date, so you can easily track changes over time and revisit previous test runs.

---

## Advanced Usage

### Customizing the Backstop Configuration

If you need to customize the BackstopJS configuration further, you can manually edit the `backstop.json` file after it has been generated. The `generate-backstop-config.js` script will create a base configuration, but it can be adjusted to meet specific testing needs.

### Saving Results in a Specific Directory

To save results in a specific directory (e.g., for a particular test cycle or project), modify the paths in the `backstop.json` configuration accordingly. Ensure that the `bitmaps_reference`, `bitmaps_test`, and `html_report` paths are correctly set up.

---

By following these instructions, QA teams can efficiently manage and execute visual regression tests, ensuring consistent and accurate results across multiple runs and over time.
