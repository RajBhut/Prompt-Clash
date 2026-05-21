import asyncio
import random
from abc import ABC, abstractmethod
from app.config import get_settings


class AIProvider(ABC):
    """Base interface for AI generation providers."""

    @abstractmethod
    async def generate(self, prompt: str) -> str:
        raise NotImplementedError


class MockProvider(AIProvider):
 

    async def generate(self, prompt: str) -> str:
        await asyncio.sleep(random.uniform(1.5, 4.0))

        if random.random() < 0.1:
            raise Exception("Mock generation failed — simulated provider error")

        mock_outputs = [
            f"A creative response to: \"{prompt[:80]}...\"\n\n"
            f"In a world where imagination meets reality, the concept of '{prompt[:40]}' "
            f"transforms into something extraordinary. Picture a canvas of possibilities, "
            f"each stroke of thought painting a vivid scene that challenges convention "
            f"and inspires wonder.\n\n"
            f"The essence of this creation lies not in its complexity, but in its "
            f"ability to evoke emotion and spark conversation. It is both a mirror "
            f"reflecting our deepest thoughts and a window opening to unexplored horizons.",

            f"Creative exploration of: \"{prompt[:80]}...\"\n\n"
            f"Imagine standing at the intersection of art and technology, where the prompt "
            f"'{prompt[:40]}' becomes the seed of something remarkable. What emerges is "
            f"a tapestry woven with threads of innovation and tradition.\n\n"
            f"This piece invites you to question, to dream, and to see the familiar "
            f"through an unfamiliar lens. Every detail serves a purpose, every nuance "
            f"tells a story waiting to unfold.",

            f"Inspired by: \"{prompt[:80]}...\"\n\n"
            f"The creative spirit behind '{prompt[:40]}' channels raw energy into "
            f"structured beauty. Like a symphony finding its rhythm, each element "
            f"builds upon the last to create something greater than the sum of its parts.\n\n"
            f"What makes this truly special is its authenticity — it doesn't try to be "
            f"something it's not. Instead, it embraces its nature and transforms "
            f"limitation into liberation.",
        ]
        return random.choice(mock_outputs)


class OpenAIProvider(AIProvider):
    """OpenAI API provider (requires OPENAI_API_KEY)."""

    async def generate(self, prompt: str) -> str:
        settings = get_settings()
        if not settings.OPENAI_API_KEY:
            raise Exception("OPENAI_API_KEY not configured")

        try:
            import openai
            client = openai.AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
            response = await client.chat.completions.create(
                model="gpt-4",
                messages=[
                    {"role": "system", "content": "You are a creative AI assistant participating in a creative battle. Generate compelling, creative content based on the given prompt."},
                    {"role": "user", "content": prompt},
                ],
                max_tokens=500,
            )
            return response.choices[0].message.content
        except ImportError:
            raise Exception("openai package not installed. Run: pip install openai")


def get_ai_provider() -> AIProvider:
    """Factory function to get the configured AI provider."""
    settings = get_settings()
    provider_map = {
        "mock": MockProvider,
        "openai": OpenAIProvider,
    }
    provider_class = provider_map.get(settings.AI_PROVIDER, MockProvider)
    return provider_class()
