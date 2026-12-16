import asyncio
import os
import edge_tts

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "public", "audio")
os.makedirs(OUT_DIR, exist_ok=True)

FEMALE = "en-US-JennyNeural"
MALE = "en-US-GuyNeural"

# (filename_without_ext, text, voice)
ITEMS = [
    # Placement test
    ("pt_1", "Good morning! My name is Omar and I live in Cairo.", MALE),
    ("pt_2", "Yesterday, I went to the supermarket to buy some bread and fresh tomatoes.", FEMALE),
    ("pt_3", "If you listen to short stories every day, your comprehension will improve much faster.", FEMALE),

    # Core vocabulary & dictionary words
    ("w_morning", "morning", FEMALE),
    ("w_coffee", "coffee", FEMALE),
    ("w_tea", "tea", FEMALE),
    ("w_water", "water", FEMALE),
    ("w_work", "work", MALE),
    ("w_study", "study", FEMALE),
    ("w_speak", "speak", MALE),
    ("w_listen", "listen", FEMALE),
    ("w_read", "read", FEMALE),
    ("w_write", "write", MALE),
    ("w_friend", "friend", FEMALE),
    ("w_live", "live", MALE),
    ("w_breakfast", "breakfast", FEMALE),
    ("w_today", "today", FEMALE),
    ("w_market", "market", FEMALE),
    ("w_buy", "buy", MALE),
    ("w_bread", "bread", FEMALE),
    ("w_cheese", "cheese", FEMALE),
    ("w_apple", "apple", FEMALE),
    ("w_need", "need", MALE),
    ("w_dinner", "dinner", FEMALE),
    ("w_hello", "hello", FEMALE),
    ("w_please", "please", FEMALE),
    ("w_thanks", "thanks", MALE),
    ("w_metro", "metro", MALE),
    ("w_office", "office", MALE),
    ("w_story", "story", FEMALE),
    ("w_english", "English", FEMALE),
    ("w_arabic", "Arabic", FEMALE),
    ("w_happy", "happy", FEMALE),
    ("w_fresh", "fresh", FEMALE),
    ("w_sugar", "sugar", FEMALE),
    ("w_milk", "milk", FEMALE),
    ("w_juice", "juice", FEMALE),
    ("w_tomato", "tomato", FEMALE),
    ("w_rice", "rice", MALE),
    ("w_chicken", "chicken", MALE),

    # Unit 1 Vocab examples
    ("u1_v1_ex", "Good morning! How are you?", FEMALE),
    ("u1_v2_ex", "I drink coffee every morning.", MALE),
    ("u1_v3_ex", "I eat breakfast at seven.", FEMALE),
    ("u1_v4_ex", "I work from nine to five.", MALE),
    ("u1_v5_ex", "I study English for fifteen minutes.", FEMALE),
    ("u1_v6_ex", "Listen carefully to the audio.", FEMALE),
    ("u1_v7_ex", "I read a short story every night.", FEMALE),
    ("u1_v8_ex", "Do you speak Arabic?", MALE),
    ("u1_v9_ex", "Karim is my best friend.", MALE),
    ("u1_v10_ex", "I live in Giza.", MALE),
    ("u1_v11_ex", "Today is a busy day.", FEMALE),
    ("u1_v12_ex", "Please write your name here.", FEMALE),

    # Unit 1 Grammar examples
    ("u1_g1_1", "I am ready to learn English.", FEMALE),
    ("u1_g1_2", "Sara is a doctor in Cairo.", FEMALE),
    ("u1_g1_3", "We are at the coffee shop.", MALE),
    ("u1_g2_1", "I wake up at seven every day.", FEMALE),
    ("u1_g2_2", "Omar drinks coffee in the morning.", MALE),
    ("u1_g2_3", "She does not work on Friday.", FEMALE),
    ("u1_g2_4", "Do you listen to English stories?", FEMALE),

    # Unit 1 Listening 1 (Dialogue)
    ("u1_l1_1", "Good morning, Karim! How are you today?", MALE),
    ("u1_l1_2", "Good morning, Omar. I am fine, thanks!", FEMALE),
    ("u1_l1_3", "Do you want a cup of coffee with milk?", MALE),
    ("u1_l1_4", "Yes, please. No sugar for me.", FEMALE),
    ("u1_l1_5", "Great! Do you work at the office today?", MALE),
    ("u1_l1_6", "Yes, I take the metro at nine.", FEMALE),

    # Unit 1 Listening 2 (Monologue)
    ("u1_l2_1", "Hello! My name is Sara and I live in Cairo.", FEMALE),
    ("u1_l2_2", "I wake up early at seven every morning.", FEMALE),
    ("u1_l2_3", "I eat breakfast with my family, then I walk to the station.", FEMALE),
    ("u1_l2_4", "In the evening, I read a short English story.", FEMALE),
    ("u1_l2_5", "I practice listening for fifteen minutes before I sleep.", FEMALE),

    # Unit 1 Reading 1
    ("u1_r1_1", "Omar lives in a quiet street in Cairo. Today is a sunny morning.", MALE),
    ("u1_r1_2", "He wakes up at seven and drinks a hot cup of tea. Then he eats fresh bread and cheese for breakfast.", MALE),
    ("u1_r1_3", "At eight, Omar walks to the metro station. He listens to English audio on his phone.", MALE),
    ("u1_r1_4", "He arrives at his office at nine. Omar is happy because he practices English every day.", MALE),

    # Unit 1 Reading 2
    ("u1_r2_1", "Hello! Welcome to our coffee shop.", MALE),
    ("u1_r2_2", "Hi! Can I see the menu, please?", FEMALE),
    ("u1_r2_3", "Yes, here you are. What do you want today?", MALE),
    ("u1_r2_4", "I want one cup of coffee with milk and a bottle of cold water.", FEMALE),
    ("u1_r2_5", "Great! That is fifty pounds.", MALE),

    # Unit 1 Speaking & Quiz
    ("u1_s1", "Good morning! My name is Omar.", MALE),
    ("u1_s2", "I live in Cairo and I work in an office.", MALE),
    ("u1_s3", "I practice English for fifteen minutes every day.", FEMALE),
    ("u1_s4", "One cup of coffee with milk, please.", FEMALE),
    ("u1_q4", "I drink coffee today.", FEMALE),
    ("u1_q8", "Good morning my friend.", MALE),

    # Unit 2 Vocab, Grammar, Listening, Reading, Speaking, Quiz
    ("u2_v1_ex", "She goes to the market.", FEMALE),
    ("u2_v2_ex", "I want to buy some fruit.", MALE),
    ("u2_v3_ex", "We buy fresh bread.", FEMALE),
    ("u2_v4_ex", "Bread and cheese for breakfast.", FEMALE),
    ("u2_v5_ex", "An apple a day is healthy.", FEMALE),
    ("u2_v6_ex", "I need a bottle of water.", MALE),
    ("u2_v7_ex", "We need milk and eggs.", FEMALE),
    ("u2_v8_ex", "Dinner is ready at eight.", FEMALE),
    ("u2_g1_1", "I eat an apple every day.", FEMALE),
    ("u2_g1_2", "We need some fresh bread.", FEMALE),
    ("u2_g1_3", "Do you have any milk?", MALE),
    ("u2_l1_1", "Omar, we need to buy food for dinner.", FEMALE),
    ("u2_l1_2", "Okay! Do we have any rice and chicken?", MALE),
    ("u2_l1_3", "We have some rice, but we need chicken and tomatoes.", FEMALE),
    ("u2_l1_4", "What about fruit? Do you want some apples?", MALE),
    ("u2_l1_5", "Yes, please! Buy three apples and some juice.", FEMALE),
    ("u2_r1_1", "In the evening, Nadia walks to the small market near her home. She has a short shopping list in her bag.", FEMALE),
    ("u2_r1_2", "She buys fresh bread, white cheese, and four red tomatoes. She also buys a bottle of orange juice.", FEMALE),
    ("u2_r1_3", "At home, her family cooks a nice dinner together. Everyone is happy and hungry!", FEMALE),
    ("u2_s1", "We need some fresh bread and cheese.", FEMALE),
    ("u2_s2", "Do you have any cold orange juice?", MALE),
    ("u2_s3", "How much are the red apples?", FEMALE),
    ("u2_q4", "I need water please.", MALE),
]


async def gen_one(sem, name, text, voice):
    path = os.path.join(OUT_DIR, f"{name}.mp3")
    if os.path.exists(path) and os.path.getsize(path) > 500:
        return
    async with sem:
        communicate = edge_tts.Communicate(text, voice)
        await communicate.save(path)


async def main():
    sem = asyncio.Semaphore(6)
    await asyncio.gather(*(gen_one(sem, n, t, v) for n, t, v in ITEMS))
    print(f"Generated {len(ITEMS)} audio files in {OUT_DIR}")


if __name__ == "__main__":
    asyncio.run(main())
