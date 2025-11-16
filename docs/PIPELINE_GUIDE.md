# BrainSAIT Arabic Corpora Pipeline Guide

**BRAINSAIT**: Healthcare-compliant voice data pipeline  
**BILINGUAL**: Saudi Arabic dialect processing  
**MEDICAL**: HIPAA-compliant data handling

## Overview

This pipeline ingests, processes, and prepares Arabic text corpora for fine-tuning OpenAI's Realtime API to support Saudi dialect voice interactions in healthcare contexts.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                  Arabic Corpora Pipeline                     │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│  Stage 1: Download                                          │
│  - Fetch datasets from approved sources                     │
│  - Verify file integrity (SHA256)                           │
│  - Track download status in inventory CSV                   │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│  Stage 2: Extract & Clean                                   │
│  - Unzip/extract archives                                   │
│  - Parse text from various formats                          │
│  - Deduplicate using MD5 hashing                            │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│  Stage 3: Saudi Dialect Filtering                           │
│  - Detect Saudi dialect markers (Najdi)                     │
│  - Score confidence based on marker density                 │
│  - Extract conversational segments                          │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│  Stage 4: Output & Validation                               │
│  - Save as JSONL (newline-delimited JSON)                   │
│  - Generate processing statistics                           │
│  - Update inventory with ingestion status                   │
└─────────────────────────────────────────────────────────────┘
```

## Quick Start

### 1. Install Dependencies

```bash
cd /Users/fadil369/openai-realtime-sip
pip install -r requirements.txt
```

### 2. Configure Inventory

Edit `data/arabic_corpora_inventory.csv` to add or modify datasets:

```csv
Dataset Name,Description / Domain,Approximate Size,License / Usage Notes,Download Link,Filtering Notes,Ingestion Status
OSCAR (Arabic subset),"Web-crawl corpus","700 MB","Open web-crawl","https://...","Filter for Saudi dialect",Pending
```

### 3. Run Pipeline

```bash
python src/pipelines/pipeline_arabic_corpora.py
```

### 4. Monitor Progress

Check logs in real-time:

```bash
tail -f logs/pipeline_arabic_corpora.log
```

## Dataset Inventory

### Critical Priority (Saudi Dialect)

| Dataset | Size | Dialect Relevance | Status |
|---------|------|-------------------|--------|
| **Saudi Tweets Mega Corpus (STMC)** | 26.3 GB | ⭐⭐⭐⭐⭐ High | Pending |
| **Saudi Forum Corpus** | Included in STMC | ⭐⭐⭐⭐⭐ High | Pending |

### High Priority (Arabic Foundation)

| Dataset | Size | Dialect Relevance | Status |
|---------|------|-------------------|--------|
| **OSCAR Arabic** | ~700 MB/shard | ⭐⭐⭐ Medium | Pending |
| **AraCorpus** | 1.9B words | ⭐⭐⭐ Medium | Pending |

### Medium Priority (Knowledge Base)

| Dataset | Size | Dialect Relevance | Status |
|---------|------|-------------------|--------|
| **Arabic Wikipedia** | Several GB | ⭐⭐ Low (MSA) | Pending |
| **OpenITI Corpus** | 1.46B words | ⭐ Low (Classical) | Pending |

## Saudi Dialect Detection

The pipeline uses linguistic markers to identify Saudi (Najdi) dialect:

### Common Markers

```python
SAUDI_DIALECT_MARKERS = [
    r'\bوش\b',        # "what" (Najdi)
    r'\bكيفك\b',      # "how are you"
    r'\bمدري\b',      # "I don't know"
    r'\bزين\b',       # "good"
    r'\bيا\s*سلام\b', # "wow" (amazement)
    r'\bيعني\b',      # "I mean"
    r'\bطيب\b',       # "okay"
    r'\bصح\b',        # "right"
]
```

### Confidence Scoring

- **Confidence = markers_found / (words / 100)**
- **Threshold**: ≥1 marker per 100 words = Saudi dialect
- Higher confidence = more conversational/colloquial

## Output Format

Cleaned data is saved as JSONL (JSON Lines):

```jsonl
{"text": "كيفك؟ زين الحمد لله", "confidence": 0.15, "source": "stmc_tweets.txt", "timestamp": "2024-01-15T10:30:00Z"}
{"text": "وش رأيك في الموضوع؟", "confidence": 0.12, "source": "saudi_forums.txt", "timestamp": "2024-01-15T10:30:01Z"}
```

### Fields

- **text**: Cleaned Arabic text segment
- **confidence**: Saudi dialect confidence score (0-1)
- **source**: Original file name
- **timestamp**: Processing timestamp (ISO 8601)

## Directory Structure

```
data/
├── arabic_corpora_inventory.csv  # Master tracking file
├── downloads/                     # Raw downloaded files
│   ├── OSCAR_Arabic.zip
│   ├── Saudi_Tweets_Mega_Corpus.tar.gz
│   └── ...
├── cleaned/                       # Extracted and deduplicated
│   ├── OSCAR_Arabic/
│   ├── Saudi_Tweets_Mega_Corpus_cleaned.jsonl
│   └── ...
└── processed/                     # Ready for model training
    ├── saudi_dialect_train.jsonl
    ├── saudi_dialect_val.jsonl
    └── saudi_dialect_test.jsonl

logs/
├── pipeline_arabic_corpora.log    # Detailed execution log
└── pipeline_stats_YYYYMMDD_HHMMSS.json  # Stats snapshot
```

## Pipeline Statistics

After each run, the pipeline generates statistics:

```json
{
  "downloaded": 5,
  "cleaned": 5,
  "filtered": 125000,
  "errors": 0,
  "total_size_mb": 3500.5
}
```

## Next Steps

### 1. Advanced Filtering

Expand `detect_saudi_dialect()` with:
- **Phonetic features** (e.g., ج → g sound)
- **Morphological patterns** (verb conjugations)
- **Lexical databases** (Saudi-specific vocabulary)

### 2. ASR/TTS Preparation

Convert text to audio training data:
- Pair with Saudi Arabic TTS (e.g., Google Cloud TTS `ar-XA-Wavenet-A`)
- Generate synthetic voice samples
- Create paired text-audio dataset

### 3. Model Fine-Tuning

Use processed corpora to:
- Fine-tune OpenAI Realtime API for Saudi dialect
- Train custom pronunciation models
- Improve medical terminology recognition

### 4. Orchestration

For production, consider:
- **Apache Airflow**: Schedule daily ingestion
- **Dagster**: Data asset pipeline with versioning
- **Prefect**: Dynamic workflow orchestration

## HIPAA Compliance

### Data Privacy

- **No PHI**: Corpora must not contain patient health information
- **Audit Trail**: Every processing step is logged
- **Encryption**: All data at rest is encrypted (implement using LUKS/VeraCrypt)

### Secure Processing

```python
# HIPAA: Mask any potential PHI before logging
def safe_log(text: str) -> str:
    """Remove potential PHI from log messages"""
    # Mask phone numbers
    text = re.sub(r'\d{10}', '[PHONE]', text)
    # Mask emails
    text = re.sub(r'\S+@\S+', '[EMAIL]', text)
    return text

logger.info(safe_log(f"Processing: {text}"))
```

## Troubleshooting

### Download Failures

```bash
# Check network connectivity
curl -I https://huggingface.co/datasets/faisalq/STMC

# Retry with manual download
wget https://huggingface.co/datasets/faisalq/STMC/resolve/main/file.tar.gz
mv file.tar.gz data/downloads/Saudi_Tweets_Mega_Corpus.tar.gz
```

### Extraction Errors

```bash
# Verify archive integrity
unzip -t data/downloads/OSCAR_Arabic.zip

# Manual extraction
cd data/cleaned
unzip ../downloads/OSCAR_Arabic.zip
```

### Low Saudi Dialect Detection

If confidence scores are too low:
1. Review and expand `SAUDI_DIALECT_MARKERS`
2. Lower confidence threshold (current: 0.01)
3. Add contextual analysis (sentence structure, collocations)

## Performance Optimization

### Parallel Processing

```python
from concurrent.futures import ProcessPoolExecutor

def process_file(file_path):
    # Process single file
    pass

with ProcessPoolExecutor(max_workers=4) as executor:
    executor.map(process_file, text_files)
```

### Incremental Processing

```python
# Resume from last checkpoint
checkpoint_file = LOGS_DIR / "checkpoint.json"
if checkpoint_file.exists():
    with open(checkpoint_file) as f:
        checkpoint = json.load(f)
        start_index = checkpoint['last_processed_index']
```

## Contributing

When adding new datasets to the inventory:

1. **Verify License**: Ensure commercial use is allowed
2. **Test Download**: Confirm download link works
3. **Document Dialect**: Note dialect features and relevance
4. **Update CSV**: Add row to `arabic_corpora_inventory.csv`

## References

- [BrainSAIT OID Registry](https://oid-base.com/get/1.3.6.1.4.1.61026)
- [Saudi Dialect Linguistics](https://en.wikipedia.org/wiki/Najdi_Arabic)
- [FHIR R4 Specification](https://hl7.org/fhir/R4/)
- [OpenAI Realtime API](https://platform.openai.com/docs/guides/realtime)

---

**BRAINSAIT** | Healthcare Voice Technology for Saudi Arabia & Sudan
