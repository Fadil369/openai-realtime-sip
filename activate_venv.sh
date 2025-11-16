#!/bin/bash
# BrainSAIT: Activate Python virtual environment
source venv/bin/activate
echo "✅ Virtual environment activated"
echo "Python: $(python --version)"
echo "Pip packages: $(pip list | wc -l) installed"
echo ""
echo "To run pipeline:"
echo "  python src/pipelines/pipeline_arabic_corpora.py"
echo ""
echo "To deactivate:"
echo "  deactivate"
