import sys
sys.path.insert(0,'vendor')
import asyncio,edge_tts
takes=[
 ('en-US-GuyNeural','One more rep!', '+9%'),
 ('en-US-JennyNeural','That was the plan.', '+7%'),
 ('hi-IN-SwaraNeural','अब मेरी बारी है।', '+8%'),
 ('en-US-AndrewNeural','Make something unforgettable.', '+12%'),
 ('en-GB-RyanNeural','Dream bigger.', '+6%'),
 ('hi-IN-MadhurNeural','बड़े सपने देखो।', '+16%'),
 ('te-IN-ShrutiNeural','పెద్ద కలలు కనండి.', '+17%'),
 ('es-MX-DaliaNeural','Sueña en grande.', '+14%'),
 ('en-US-ChristopherNeural','That was the plan.', '+10%'),
 ('en-IN-NeerjaNeural','Make something unforgettable.', '+9%')]
async def go(i):
 v,s,r=takes[i]
 t=edge_tts.Communicate(s,v,rate=r,boundary='WordBoundary')
 with open(f'v{i}.mp3','wb') as f:
  async for c in t.stream():
   if c['type']=='audio':f.write(c['data'])
   else:print(i,c,flush=True)
async def main():
 for i in range(len(takes)):
  try:await go(i)
  except Exception as e:print(i,e)
asyncio.run(main())
