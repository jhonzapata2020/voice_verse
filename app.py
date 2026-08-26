import whisper

# 1. Cargar el modelo local de Whisper
print("Cargando el modelo Whisper...")
model = whisper.load_model("base")

# 2. Tu archivo de audio
audio_file = "tu_audio.mp3"

print(f"Transcribiendo el archivo: {audio_file}...")
result = model.transcribe(audio_file)

print("\n--- ¡Transcripción Exitosa! ---")
print(result["text"])