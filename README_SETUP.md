# BrainSAIT Setup Complete ✅

## Python Virtual Environment

Virtual environment has been created and all dependencies installed.

### Installed Packages

- ✅ **fhir.resources** (8.1.0) - FHIR R4 healthcare resources
- ✅ **pandas** (2.3.3) - Data processing
- ✅ **pyarabic** (0.6.15) - Arabic text processing
- ✅ **arabic-reshaper** (3.0.0) - Arabic text reshaping
- ✅ **python-bidi** (0.6.7) - Bidirectional text support
- ✅ **requests** (2.32.5) - HTTP library
- ✅ **pytest** (9.0.1) - Testing framework
- ✅ **black** (25.11.0) - Code formatter
- ✅ **flake8** (7.3.0) - Linter
- ✅ **mypy** (1.18.2) - Type checker

## Quick Start

### 1. Activate Virtual Environment

```bash
# Option 1: Use helper script
source ./activate_venv.sh

# Option 2: Direct activation
source venv/bin/activate
```

### 2. Run Arabic Corpora Pipeline

```bash
# Make sure venv is activated first
python src/pipelines/pipeline_arabic_corpora.py
```

### 3. Monitor Progress

```bash
# In another terminal
tail -f logs/pipeline_arabic_corpora.log
```

## Expected Pipeline Output

```
================================================================================
🚀 Starting BrainSAIT Arabic Corpora Ingestion Pipeline
================================================================================

📚 Processing: OSCAR (Arabic subset)
   Description: Large multilingual web-crawl corpus (Arabic part)
   Size: Shards ~700 MB each for language segments

⬇ Downloading OSCAR_Arabic from https://huggingface.co/datasets/oscar-corpus/oscar
  Progress: 10.0% (70.0 MB)
  Progress: 20.0% (140.0 MB)
  ...
✓ Downloaded to data/downloads/OSCAR_Arabic.zip (700 MB)
  SHA256: abc123...

📦 Extracting data/downloads/OSCAR_Arabic.zip to data/cleaned/OSCAR_Arabic
✓ Extracted to data/cleaned/OSCAR_Arabic

🧹 Cleaning and filtering data/downloads/OSCAR_Arabic.zip
  Found 50 text files to process
  Processing oscar_1.txt
  Processing oscar_2.txt
  ...
✓ Cleaned: 1000000 lines → 15000 Saudi dialect segments
✓ Saved to data/cleaned/OSCAR_Arabic_cleaned.jsonl

✓ OSCAR (Arabic subset): Complete

================================================================================
📊 Pipeline Execution Summary
================================================================================
Total time: 1234.56 seconds
Downloaded: 5 datasets
Cleaned: 5 datasets
Saudi dialect segments: 125000
Total size: 3500.50 MB
Errors: 0
================================================================================
```

## Directory Structure After Pipeline Run

```
data/
├── arabic_corpora_inventory.csv    # Updated with ingestion status
├── downloads/                       # Downloaded datasets
│   ├── OSCAR_Arabic.zip
│   ├── Saudi_Tweets_Mega_Corpus.tar.gz
│   ├── AraCorpus.zip
│   ├── Arabic_Wikipedia.tar.gz
│   └── OpenITI_Corpus.zip
├── cleaned/                         # Processed data
│   ├── OSCAR_Arabic_cleaned.jsonl
│   ├── Saudi_Tweets_Mega_Corpus_cleaned.jsonl
│   ├── AraCorpus_cleaned.jsonl
│   ├── Arabic_Wikipedia_cleaned.jsonl
│   └── OpenITI_Corpus_cleaned.jsonl
└── processed/                       # Ready for training
    ├── saudi_dialect_train.jsonl   (to be created)
    ├── saudi_dialect_val.jsonl     (to be created)
    └── saudi_dialect_test.jsonl    (to be created)

logs/
├── pipeline_arabic_corpora.log     # Detailed execution log
└── pipeline_stats_20241116_041500.json  # Statistics snapshot
```

## Cleaned Data Format (JSONL)

Each line is a JSON object:

```json
{"text": "كيفك؟ زين الحمد لله", "confidence": 0.15, "source": "stmc_tweets.txt", "timestamp": "2024-11-16T04:10:00Z"}
{"text": "وش رأيك في الموضوع؟", "confidence": 0.12, "source": "saudi_forums.txt", "timestamp": "2024-11-16T04:10:01Z"}
{"text": "مدري والله، طيب نشوف", "confidence": 0.18, "source": "stmc_tweets.txt", "timestamp": "2024-11-16T04:10:02Z"}
```

## Pipeline Statistics

After completion, check `logs/pipeline_stats_*.json`:

```json
{
  "downloaded": 5,
  "cleaned": 5,
  "filtered": 125000,
  "errors": 0,
  "total_size_mb": 3500.5
}
```

## Troubleshooting

### "ModuleNotFoundError"
Make sure virtual environment is activated:
```bash
source venv/bin/activate
```

### "Permission denied" on downloads
Check network connectivity and dataset URLs in `data/arabic_corpora_inventory.csv`

### Low confidence scores
If Saudi dialect detection confidence is low:
1. Review `SAUDI_DIALECT_MARKERS` in the pipeline
2. Lower threshold in `detect_saudi_dialect()` method
3. Add more dialect-specific markers

### Memory errors
For large datasets like STMC (26 GB):
- Process in chunks (currently limited to 10 files per dataset)
- Increase chunk size or remove limit
- Use streaming processing

## Next Steps After Pipeline

1. **Review Cleaned Data**
   ```bash
   head -10 data/cleaned/Saudi_Tweets_Mega_Corpus_cleaned.jsonl
   ```

2. **Split for Training**
   - Create train/validation/test splits (80/10/10)
   - Balance by confidence scores

3. **Fine-Tune OpenAI Model**
   - Convert JSONL to OpenAI fine-tuning format
   - Upload via OpenAI API
   - Monitor fine-tuning progress

4. **Test Voice Integration**
   - Update `OPENAI_CONFIG` in `src/config/constants.ts`
   - Test with sample Saudi dialect phrases
   - Validate pronunciation and comprehension

## Support

- **Documentation**: See `docs/` directory
- **Pipeline Guide**: `docs/PIPELINE_GUIDE.md`
- **Arabic Voice Guide**: `docs/ARABIC_VOICE_GUIDE.md`

---

**BrainSAIT Healthcare Technology**  
OID: `1.3.6.1.4.1.61026`
