var VIDEO_SECTIONS = {
 "bidirectional": [
  {
   "setting": "wan22_704",
   "id": 64,
   "label": "Wan2.2-TI2V-5B · 704×1280 (native resolution)",
   "note": null,
   "prompt": "A cinematic scene from a classic western movie, featuring a rugged man riding a powerful horse through the vast Gobi Desert at sunset. The man, dressed in a dusty cowboy hat and a worn leather jacket, reins tightly on the horse's neck as he gallops across the golden sands. The sun sets dramatically behind them, casting long shadows and warm hues across the landscape. The background is filled with rolling dunes and sparse, rocky outcrops, emphasizing the harsh beauty of the desert. A dynamic wide shot from a low angle, capturing both the man and the expansive desert vista.",
   "speedup": 1.5,
   "w": 1280,
   "h": 704,
   "fps": 24.0
  },
  {
   "setting": "wan22_704",
   "id": 43,
   "label": "Wan2.2-TI2V-5B · 704×1280 (native resolution)",
   "note": null,
   "prompt": "A cinematic and grainy photograph captures a white and orange tabby cat joyfully darting through a dense garden, as if chasing something. The cat’s eyes are wide and filled with happiness as it jogs forward, scanning the branches, flowers, and leaves. The narrow path winds between the lush greenery, and the scene is captured from a ground-level angle, providing a low and intimate perspective. The image has warm tones and a subtle grainy texture, with scattered daylight filtering through the leaves and plants above, creating a warm contrast that highlights the cat’s orange fur. The shot is clear and sharp, with a shallow depth of field that focuses solely on the cat’s movements and expressions.",
   "speedup": 1.47,
   "w": 1280,
   "h": 704,
   "fps": 24.0
  },
  {
   "setting": "wan22_1440",
   "id": 42,
   "label": "Wan2.2-TI2V-5B · 1440×2560",
   "note": "Beyond the native resolution: 1440×2560 has about 4× the pixels of Wan2.2's native 704×1280.",
   "prompt": "A vibrant and lively vlog-style photo of a corgi in tropical Maui, showcasing the dog energetically filming itself on a sandy beach. The corgi stands on the shore, one paw slightly lifted, with a joyful and curious expression. It wears a colorful collar and a small backpack camera slung over its neck. The background features a lush, palm-fringed beach with clear turquoise waters and a bright blue sky. The photo has a warm, natural lighting effect, capturing the corgi from a slightly elevated angle, emphasizing its playful and adventurous spirit.",
   "speedup": 1.91,
   "w": 2560,
   "h": 1440,
   "fps": 24.0
  },
  {
   "setting": "wan22_1440",
   "id": 64,
   "label": "Wan2.2-TI2V-5B · 1440×2560",
   "note": "Beyond the native resolution: 1440×2560 has about 4× the pixels of Wan2.2's native 704×1280.",
   "prompt": "A cinematic scene from a classic western movie, featuring a rugged man riding a powerful horse through the vast Gobi Desert at sunset. The man, dressed in a dusty cowboy hat and a worn leather jacket, reins tightly on the horse's neck as he gallops across the golden sands. The sun sets dramatically behind them, casting long shadows and warm hues across the landscape. The background is filled with rolling dunes and sparse, rocky outcrops, emphasizing the harsh beauty of the desert. A dynamic wide shot from a low angle, capturing both the man and the expansive desert vista.",
   "speedup": 2.15,
   "w": 2560,
   "h": 1440,
   "fps": 24.0
  }
 ],
 "autoregressive": [
  {
   "setting": "sf_720",
   "id": 6,
   "label": "Self-Forcing · 720×1248",
   "note": null,
   "prompt": "A close-up shot of a Victoria crowned pigeon in a naturalistic wildlife photography style, showcasing its striking blue plumage and red chest. The bird’s crest is adorned with delicate, lacy feathers, and its eye is a striking red color, adding to its regal and majestic appearance. The pigeon’s head is tilted slightly to the side, giving it a regal gaze. The background is blurred, emphasizing the bird’s striking beauty against a soft, muted backdrop. The lighting highlights the bird’s feathers, creating a vibrant and lifelike image.",
   "speedup": 1.48,
   "w": 1248,
   "h": 720,
   "fps": 16.0
  },
  {
   "setting": "sf_720",
   "id": 17,
   "label": "Self-Forcing · 720×1248",
   "note": null,
   "prompt": "A dynamic shot from behind a white vintage SUV with a black roof rack as it speeds up a steep dirt road surrounded by towering redwood trees on a rugged mountain slope. Dust kicks up from its tires, and the sunlight shines on the SUV, casting a warm glow over the scene. The dirt road curves gently into the distance, with no other vehicles in sight. The trees on either side are dense redwoods, with patches of greenery scattered throughout. The car navigates the curve with ease, making it seem as if it is on a thrilling drive through the rugged terrain. The dirt road is framed by steep hills and mountains, with a clear blue sky above and wispy clouds drifting by. The camera captures the vehicle from the rear, emphasizing its powerful and adventurous journey.",
   "speedup": 1.45,
   "w": 1248,
   "h": 720,
   "fps": 16.0
  },
  {
   "setting": "sf_1080",
   "id": 43,
   "label": "Self-Forcing · 1088×1872",
   "note": "Beyond the training resolution: Self-Forcing is trained at 480×832, and 1088×1872 has about 5× its pixels.",
   "prompt": "A cinematic and grainy photograph captures a white and orange tabby cat joyfully darting through a dense garden, as if chasing something. The cat’s eyes are wide and filled with happiness as it jogs forward, scanning the branches, flowers, and leaves. The narrow path winds between the lush greenery, and the scene is captured from a ground-level angle, providing a low and intimate perspective. The image has warm tones and a subtle grainy texture, with scattered daylight filtering through the leaves and plants above, creating a warm contrast that highlights the cat’s orange fur. The shot is clear and sharp, with a shallow depth of field that focuses solely on the cat’s movements and expressions.",
   "speedup": 1.86,
   "w": 1872,
   "h": 1088,
   "fps": 16.0
  },
  {
   "setting": "sf_1080",
   "id": 199,
   "label": "Self-Forcing · 1088×1872",
   "note": "Beyond the training resolution: Self-Forcing is trained at 480×832, and 1088×1872 has about 5× its pixels.",
   "prompt": "A dramatic and imposing vulture soaring through a vast, open sky, its wings spread wide in a slow, deliberate circle. The vulture has a weathered, dark brown plumage with stark white patches, giving it a striking appearance. Its keen, piercing eyes survey the landscape below, and its sharp talons are clearly visible as it adjusts its flight. The background is a mix of rolling hills and sparse vegetation, with a hint of blue sky and clouds in the distance, creating a sense of isolation and desolation. The photo has a high contrast and sharp focus, emphasizing the vulture's powerful presence. A medium shot from a slightly elevated angle, capturing the vulture in mid-flight.",
   "speedup": 1.86,
   "w": 1872,
   "h": 1088,
   "fps": 16.0
  }
 ]
};
