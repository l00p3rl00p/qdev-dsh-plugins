# Prerequisites: an existing Marimo environment and the official soup-cli installation.
# Open with the existing Marimo installation. Set SOUP_PYTHON to its SOUP interpreter
# if soup-cli is installed in a separate environment; otherwise use the notebook's Python.
# This notebook never installs dependencies.
import marimo

__generated_with = "0.20.4"
app = marimo.App(width="medium")

@app.cell
def _():
    import marimo as mo
    return (mo,)

@app.cell
def _(mo):
    mo.md("# SOUP Drift Detector Studio\nTest the official `soup_worker.py` and token distribution drift detection with Marimo. Requires an existing SOUP installation; no packages are installed by this notebook.")
    return

@app.cell
def _(mo):
    ref_input = mo.ui.text_area(value="", label="Reference text (baseline)", full_width=True)
    live_input = mo.ui.text_area(value="", label="Live text (candidate drift)", full_width=True)
    threshold_slider = mo.ui.slider(0.05, 0.5, value=0.2, step=0.01, label="Threshold")
    mo.vstack([ref_input, live_input, threshold_slider])
    return live_input, ref_input, threshold_slider

@app.cell
def _():
    import os
    import subprocess
    import sys
    from pathlib import Path

    worker_path = Path(__file__).resolve().parent.parent / "soup_worker.py"
    soup_python = os.environ.get("SOUP_PYTHON") or sys.executable
    prerequisite_error = None
    if not worker_path.is_file():
        prerequisite_error = "Existing SOUP worker not found beside the notebooks directory."
    else:
        try:
            subprocess.run(
                [soup_python, "-c",
                 "from soup_cli.utils.drift_alarm import compute_token_distribution, rolling_kl, validate_threshold"],
                text=True,
                capture_output=True,
                check=True,
                timeout=30,
            )
        except subprocess.CalledProcessError as exc:
            prerequisite_error = (
                "SOUP is unavailable in the selected Python. Set SOUP_PYTHON to the "
                "existing SOUP interpreter. " + (exc.stderr or str(exc)).strip()
            )
        except (OSError, subprocess.TimeoutExpired) as exc:
            prerequisite_error = f"Cannot check the existing SOUP interpreter: {exc}"
    return prerequisite_error, soup_python, subprocess, worker_path


@app.cell
def _(live_input, prerequisite_error, ref_input, soup_python, subprocess, threshold_slider, worker_path):
    import json

    ref_list = [line.strip() for line in ref_input.value.splitlines() if line.strip()]
    live_list = [line.strip() for line in live_input.value.splitlines() if line.strip()]

    result = None
    error = prerequisite_error
    if not error and ref_list and live_list:
        payload = {
            "reference": ref_list,
            "live": live_list,
            "threshold": threshold_slider.value,
        }
        try:
            res = subprocess.run(
                [soup_python, str(worker_path)],
                input=json.dumps(payload),
                text=True,
                capture_output=True,
                check=True,
                timeout=30,
            )
            result = json.loads(res.stdout)
        except subprocess.CalledProcessError as exc:
            error = (exc.stderr or str(exc)).strip()
        except (OSError, subprocess.TimeoutExpired, json.JSONDecodeError) as exc:
            error = str(exc)
    return error, result


@app.cell
def _(error, mo, result):
    if error:
        output = mo.callout(f"**SOUP unavailable or evaluation failed:** {error}", kind="danger")
    elif result:
        status = "🚨 **DRIFT DETECTED**" if result["drift_detected"] else "✅ **STABLE (No Drift)**"
        output = mo.md(f"""
        ### Evaluation Result
        - **Status:** {status}
        - **KL Divergence:** `{result['kl_divergence']:.4f}`
        - **Threshold:** `{result['threshold']}`
        - **Reference items:** `{result['n_reference']}`
        - **Live items:** `{result['n_live']}`
        """)
    else:
        output = mo.md("Waiting for input: enter nonblank reference and live text.")
    output
    return

if __name__ == "__main__":
    app.run()
