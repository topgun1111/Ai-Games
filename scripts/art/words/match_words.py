"""Kelime -> resim eşlemesini üretir (map.json). Önce İngilizce yazılışla aynı adlı resim aranır; istisnalar aşağıdadır.
Emojisi olan kelimeler ve sayılar atlanır. Çalıştırma: python scripts/art/words/match_words.py"""
import json,re,glob,os,sys,collections,subprocess
A={ # İngilizce yazılışa göre (aynı resmi paylaşanlar)
'mum':'mother','dad':'father','parent':'parents','grandparent':'grandparents','lunch hall':'canteen','school nurse':'nurse','headteacher':'headmaster',"student's desk":'desk','bookshelf':'bookcase',
'lesson':'teach','PE':'sports','P.E.':'sports','watch the video':'watch_cartoons','speak louder':'shout','loudly':'shout','shouting':'shout','running':'run','put the garbage out':'take_out_the_rubbish','work':'hardworking',
'eraser':'rubber','pencil sharpener':'sharpener','board':'whiteboard','smartboard':'smart_board','leave':'go_out','slowly':'slow','quickly':'fast','quick':'fast','get dressed':'put_on',
'in the morning':'morning','at noon':'noon','in the afternoon':'afternoon','in the evening':'evening','at night':'night','good afternoon':'afternoon','good evening':'evening','lunchtime':'have_lunch','learn English':'english',
'straight hair':'straight','wavy hair':'wavy','slim':'thin','earrings':'earring','fashion':'fashion_show','clothing':'clothes','oval':'oval_face','folk dance club':'folk_dance','break':'go_to_the_playground','blonde':'blond',
'resting':'relax','rest':'relax','tidying':'tidy_up','pet care':'take_care_of','holiday':'summer_holiday','guide':'take_a_tour','tour':'take_a_tour','trip':'travel','tourism':'sightseeing','adventure':'explore','historical':'ancient',
'huge':'big','enormous':'big','little':'small','steel':'metal','main dish':'meal','book':'book_a_table','reserve':'book_a_table','service':'serve','watch':'watch_cartoons',
'National Sovereignty and Children\'s Day':'childrens_day','Commemoration of Atatürk, Youth and Sports Day':'youth_day','Democracy and National Unity Day':'democracy_day','Turkish Republic of Northern Cyprus':'northern_cyprus',
'at present':'now',"it's on time":'on_time','everyday':'daily','usual':'daily','carefully':'careful','attend an event':'attend','involve':'including','organisation':'organise','mine':'my','yours':'your','hers':'her',
'Turkish':'e:🇹🇷','American':'e:🇺🇸','British':'e:🇬🇧','German':'e:🇩🇪','Iranian':'e:🇮🇷','Iraqi':'e:🇮🇶','Japanese':'e:🇯🇵','Pakistani':'e:🇵🇰','Russian':'e:🇷🇺'}
I={ # kaydın kimliğine göre: aynı yazılıp başka anlama gelenler
'g2u3-w18':'dark_hair','g2u6-w26':'fish_food','g3u2-w38':'dark_colour','g3u2-w39':'light_colour','g3u2-w28':'turkish_lesson','g5u2-w22':'turkish_lesson','g5u6-w38':'prepare_food','g5u2-w51':'shelf','g5u3-w16':'thin','g5u3-w66':'thin_thing','g5u3-w20':'round_face','g5u3-w21':'square_face',
'g5u5-w28':'near','g5u6-w46':'light_weight','g3u2-w29':'english','g3u5-w29':'gardening',
# AG-034
'g1u3-w23':'circle_shape','g1u3-w24':'square_shape','g1u3-w25':'triangle_shape','g1u3-w26':'rectangle_shape','g2u2-w70':'draw','g2u2-w71':'colour_it','g2u2-w72':'repeat_after_me',
'g2u5-w47':'play_games','g2u6-w57':'drink','g3u2-w130':'repeat_after_me','g3u4-w69':'draw','g4u2-w34':'e:🇫🇷','g4u2-w35':'e:🇮🇹','g4u2-w36':'e:🇪🇸','g4u2-w37':'e:🇨🇳','g4u2-w38':'e:🇦🇿',
'g4u2-w39':'e:🇧🇷','g4u2-w40':'e:🇪🇬','g4u2-w41':'e:🇮🇳','g4u2-w45':'foreign_language','g4u5-w39':'tidy_up','g4u5-w40':'visit','g4u6-w24':'lab','g4u6-w47':'light_weight','g5u1-w70':'on_time',
'g5u3-w126':'evening','g5u4-w56':'bake','g5u4-w60':'gardening','g5u4-w61':'collect_stamps','g5u4-w72':'our','g5u4-w73':'their','g5u5-w115':'noise','g5u5-w116':'clean_place',}
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'))+'/'; pics=set()
for m in ('a_people','b_actions','c_things','d_places','e_misc','f_extra','g_time','h_people','i_things','j_life','k_world'):
    o=subprocess.run([sys.executable,'-c',f"import {m},wk\nprint('P',*wk.W)"],cwd=R+'scripts/art/words',capture_output=True,text=True,timeout=60).stdout
    pics|={x for l in o.splitlines() if l.startswith('P ') for x in l.split()[1:]}
norm=lambda s:re.sub(r'[^a-z0-9]+','_',s.lower().replace("'",'').replace('’','').replace('é','e')).strip('_')
en,ids,used,no={}, {}, collections.OrderedDict(), []
low={k.lower():v for k,v in A.items()}
tot=c=0
for g in range(1,6):
    for u in json.load(open(f'{R}bank/seed/grade-{g}.json'))['units']:
        for w in u['words']:
            if 'emoji' in w or w['type']=='number': continue
            tot+=1;k=w['en'].lower()
            if w['id'] in I: p=I[w['id']]; ids[w['id']]=p
            else:
                p=low[k] if k in low else (norm(k) if norm(k) in pics else None)
                if p: en[k]=p
            if p:
                c+=1; used.setdefault(p,f'g{g}u{u["unit"]}'); assert p.startswith('e:') or p in pics,p
            else: no.append(w['en'])
# elle eklenen kelimeler için: resmi olmayan anlam başka ünitede tanımlıysa en'de kalır
json.dump({'en':en,'ids':ids},open(R+'scripts/art/words/map.json','w'),ensure_ascii=False,indent=0)
print(tot,c,len(used),'kullanılmayan:',sorted(pics-set(used))); print('resimsiz',len(set(no)),sorted(set(no),key=str.lower))
