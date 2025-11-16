"""
BRAINSAIT: OpenAI Voice Fine-Tuning Service
BILINGUAL: Fine-tune OpenAI Realtime API for Saudi Arabic dialect
MEDICAL: HIPAA-compliant voice model training

Integrates with:
- OpenAI Fine-Tuning API
- Twilio SIP for real-time voice calls
- Arabic corpora pipeline output (JSONL)
"""

import os
import json
import asyncio
from pathlib import Path
from typing import List, Dict, Optional
from datetime import datetime
import logging

from openai import OpenAI
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(name)s: %(message)s'
)
logger = logging.getLogger(__name__)

# Configuration
OPENAI_API_KEY = os.getenv('OPENAI_API_KEY')
CLEANED_DATA_DIR = Path('data/cleaned')
PROCESSED_DATA_DIR = Path('data/processed')
FINE_TUNING_DIR = Path('data/fine_tuning')

# Ensure directories exist
for directory in [PROCESSED_DATA_DIR, FINE_TUNING_DIR]:
    directory.mkdir(parents=True, exist_ok=True)


class VoiceFineTuner:
    """BRAINSAIT: Fine-tune OpenAI voice models for Saudi dialect"""
    
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or OPENAI_API_KEY
        if not self.api_key:
            raise ValueError("OPENAI_API_KEY is required")
        
        self.client = OpenAI(api_key=self.api_key)
        self.stats = {
            'total_segments': 0,
            'train_segments': 0,
            'val_segments': 0,
            'test_segments': 0,
        }
    
    def prepare_training_data(
        self,
        min_confidence: float = 0.1,
        train_split: float = 0.8,
        val_split: float = 0.1
    ) -> Dict[str, Path]:
        """
        BRAINSAIT: Prepare cleaned JSONL data for OpenAI fine-tuning
        
        Steps:
        1. Load all cleaned Saudi dialect segments
        2. Filter by confidence threshold
        3. Split into train/validation/test sets
        4. Convert to OpenAI fine-tuning format
        5. Save split datasets
        
        Returns:
            Dictionary with paths to train/val/test files
        """
        logger.info("=" * 80)
        logger.info("📚 Preparing Training Data for OpenAI Fine-Tuning")
        logger.info("=" * 80)
        
        # Load all cleaned segments
        all_segments = []
        for jsonl_file in CLEANED_DATA_DIR.glob('*.jsonl'):
            logger.info(f"Loading {jsonl_file.name}")
            with open(jsonl_file, 'r', encoding='utf-8') as f:
                for line in f:
                    segment = json.loads(line)
                    if segment.get('confidence', 0) >= min_confidence:
                        all_segments.append(segment)
        
        logger.info(f"Loaded {len(all_segments)} Saudi dialect segments")
        
        # Sort by confidence (highest first)
        all_segments.sort(key=lambda x: x.get('confidence', 0), reverse=True)
        
        # Split datasets
        total = len(all_segments)
        train_end = int(total * train_split)
        val_end = train_end + int(total * val_split)
        
        train_data = all_segments[:train_end]
        val_data = all_segments[train_end:val_end]
        test_data = all_segments[val_end:]
        
        # Convert to OpenAI format and save
        datasets = {
            'train': self._convert_to_openai_format(train_data, 'train'),
            'validation': self._convert_to_openai_format(val_data, 'validation'),
            'test': self._convert_to_openai_format(test_data, 'test')
        }
        
        # Update stats
        self.stats['total_segments'] = total
        self.stats['train_segments'] = len(train_data)
        self.stats['val_segments'] = len(val_data)
        self.stats['test_segments'] = len(test_data)
        
        logger.info(f"\n📊 Dataset Split:")
        logger.info(f"   Train:      {len(train_data)} segments ({len(train_data)/total*100:.1f}%)")
        logger.info(f"   Validation: {len(val_data)} segments ({len(val_data)/total*100:.1f}%)")
        logger.info(f"   Test:       {len(test_data)} segments ({len(test_data)/total*100:.1f}%)")
        
        return datasets
    
    def _convert_to_openai_format(
        self,
        segments: List[Dict],
        split: str
    ) -> Path:
        """
        Convert Saudi dialect segments to OpenAI fine-tuning format
        
        OpenAI format for chat completion fine-tuning:
        {"messages": [
            {"role": "system", "content": "You are a Saudi Arabic healthcare assistant."},
            {"role": "user", "content": "Arabic user message"},
            {"role": "assistant", "content": "Arabic assistant response"}
        ]}
        """
        output_file = FINE_TUNING_DIR / f'saudi_dialect_{split}.jsonl'
        
        converted_count = 0
        with open(output_file, 'w', encoding='utf-8') as f:
            for segment in segments:
                text = segment['text']
                
                # Create training example
                training_example = {
                    "messages": [
                        {
                            "role": "system",
                            "content": "أنت مساعد صحي سعودي. تتحدث باللهجة السعودية (النجدية). "
                                      "كن محترماً ومهنياً ومفيداً. استخدم اللهجة السعودية الطبيعية."
                        },
                        {
                            "role": "user",
                            "content": text
                        },
                        {
                            "role": "assistant",
                            "content": f"فهمت. {text}"  # Echo for training
                        }
                    ],
                    "metadata": {
                        "source": segment.get('source', 'unknown'),
                        "confidence": segment.get('confidence', 0),
                        "dialect": "saudi_najdi"
                    }
                }
                
                f.write(json.dumps(training_example, ensure_ascii=False) + '\n')
                converted_count += 1
        
        logger.info(f"✓ Saved {converted_count} examples to {output_file}")
        return output_file
    
    async def upload_training_file(self, file_path: Path) -> str:
        """Upload training file to OpenAI"""
        logger.info(f"⬆ Uploading {file_path.name} to OpenAI...")
        
        with open(file_path, 'rb') as f:
            response = self.client.files.create(
                file=f,
                purpose='fine-tune'
            )
        
        file_id = response.id
        logger.info(f"✓ Uploaded: {file_id}")
        return file_id
    
    async def create_fine_tuning_job(
        self,
        training_file_id: str,
        validation_file_id: Optional[str] = None,
        model: str = "gpt-4o-2024-08-06",
        suffix: str = "brainsait-saudi-dialect"
    ) -> str:
        """
        Create OpenAI fine-tuning job
        
        Args:
            training_file_id: OpenAI file ID for training data
            validation_file_id: Optional file ID for validation data
            model: Base model to fine-tune
            suffix: Custom suffix for fine-tuned model name
        
        Returns:
            Fine-tuning job ID
        """
        logger.info("🚀 Creating fine-tuning job...")
        
        job_params = {
            "training_file": training_file_id,
            "model": model,
            "suffix": suffix,
            "hyperparameters": {
                "n_epochs": 3,  # Adjust based on dataset size
            }
        }
        
        if validation_file_id:
            job_params["validation_file"] = validation_file_id
        
        response = self.client.fine_tuning.jobs.create(**job_params)
        
        job_id = response.id
        logger.info(f"✓ Fine-tuning job created: {job_id}")
        logger.info(f"   Model: {model}")
        logger.info(f"   Suffix: {suffix}")
        
        return job_id
    
    async def monitor_fine_tuning(self, job_id: str):
        """Monitor fine-tuning job progress"""
        logger.info(f"👀 Monitoring fine-tuning job: {job_id}")
        
        while True:
            job = self.client.fine_tuning.jobs.retrieve(job_id)
            status = job.status
            
            logger.info(f"   Status: {status}")
            
            if status == 'succeeded':
                logger.info(f"✅ Fine-tuning completed!")
                logger.info(f"   Fine-tuned model: {job.fine_tuned_model}")
                return job.fine_tuned_model
            
            elif status == 'failed':
                logger.error(f"❌ Fine-tuning failed: {job.error}")
                return None
            
            elif status in ['cancelled', 'canceled']:
                logger.warning(f"⚠️  Fine-tuning cancelled")
                return None
            
            # Wait before checking again
            await asyncio.sleep(60)  # Check every minute
    
    def save_stats(self):
        """Save fine-tuning statistics"""
        stats_file = FINE_TUNING_DIR / f'fine_tuning_stats_{datetime.now().strftime("%Y%m%d_%H%M%S")}.json'
        with open(stats_file, 'w') as f:
            json.dump(self.stats, f, indent=2)
        logger.info(f"📊 Stats saved to {stats_file}")


async def main():
    """Main fine-tuning workflow"""
    logger.info("=" * 80)
    logger.info("🎯 BrainSAIT OpenAI Voice Fine-Tuning Pipeline")
    logger.info("=" * 80)
    
    # Initialize fine-tuner
    fine_tuner = VoiceFineTuner()
    
    # Step 1: Prepare training data
    datasets = fine_tuner.prepare_training_data(
        min_confidence=0.1,  # Include segments with >10% Saudi dialect confidence
        train_split=0.8,
        val_split=0.1
    )
    
    # Step 2: Upload training files
    train_file_id = await fine_tuner.upload_training_file(datasets['train'])
    val_file_id = await fine_tuner.upload_training_file(datasets['validation'])
    
    # Step 3: Create fine-tuning job
    job_id = await fine_tuner.create_fine_tuning_job(
        training_file_id=train_file_id,
        validation_file_id=val_file_id,
        model="gpt-4o-2024-08-06",
        suffix="brainsait-saudi-v1"
    )
    
    # Step 4: Monitor progress
    fine_tuned_model = await fine_tuner.monitor_fine_tuning(job_id)
    
    if fine_tuned_model:
        logger.info("=" * 80)
        logger.info(f"✅ SUCCESS! Fine-tuned model ready: {fine_tuned_model}")
        logger.info("=" * 80)
        logger.info("\n🎙️  Next Steps:")
        logger.info("   1. Update src/config/constants.ts with new model name")
        logger.info("   2. Test with Twilio SIP integration")
        logger.info("   3. Validate Saudi dialect pronunciation")
    
    # Save statistics
    fine_tuner.save_stats()


if __name__ == "__main__":
    asyncio.run(main())
