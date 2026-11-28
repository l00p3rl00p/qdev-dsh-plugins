# /// script
# requires-python = ">=3.10"
# dependencies = ["marimo", "numpy"]
# ///

# Set SOUP_PYTHON to a Python that has soup-cli. Without it, the Python running this notebook is used.
import marimo

__generated_with = "0.20.4"
app = marimo.App(width="medium")

@app.cell
def _():
    import marimo as mo
    import numpy as np
    return mo, np

@app.cell
def _(mo):
    mo.md("# SOUP Drift Detector Studio\nTest the official `soup_worker.py` and token distribution drift detection with Marimo.")
    return

@app.cell
def _(mo):
    ref_input = mo.ui.text_area(value="The quick brown fox jumps over the lazy dog. Python programming language.", label="Reference text (baseline)", full_width=True)
    live_input = mo.ui.text_area(value="Astrophysics quantum mechanics black hole singularity galaxy nebula supernova.", label="Live text (candidate drift)", full_width=True)
    threshold_slider = mo.ui.slider(0.05, 0.5, value=0.2, step=0.01, label="Threshold")
    mo.vstack([ref_input, live_input, threshold_slider])
    return live_input, ref_input, threshold_slider

@app.cell
def _(live_input, ref_input, threshold_slider):
    import json
    import os
    import subprocess
    import sys
    from pathlib import Path

    ref_list = [line.strip() for line in ref_input.value.split("\n") if line.strip()]
    live_list = [line.strip() for line in live_input.value.split("\n") if line.strip()]

    if not ref_list: ref_list = ["baseline text"]
    if not live_list: live_list = ["live text"]

    payload = {
        "reference": ref_list,
        "live": live_list,
        "threshold": threshold_slider.value
    }

    worker_path = Path(__file__).resolve().parent.parent / "soup_worker.py"
    result = None
    error = None
    if worker_path.exists():
        try:
            res = subprocess.run(
                [os.environ.get("SOUP_PYTHON") or sys.executable, str(worker_path)],
                input=json.dumps(payload),
                text=True,
                capture_output=True,
                check=True
            )
            result = json.loads(res.stdout)
        except Exception as e:
            error = str(e) + (res.stderr if 'res' in locals() else '')
    else:
        error = "soup_worker.py not found"

    return error, payload, result

@app.cell
def _(error, mo, result):
    if error:
        output = mo.callout(f"**Worker Error:** {error}", kind="danger")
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
        output = mo.md("Waiting for evaluation...")
    output
    return

if __name__ == "__main__":
    app.run()
