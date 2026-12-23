// Resmi ya da anlamı birbirine benzeyen kelimeler: aynı soruda seçenek olmazlar, yoksa iki doğru cevap çıkar.
// Bir kelime birden çok satırda geçebilir. Yeni resim ya da kelime eklenince gözden geçirin.
const LINES=`
kid|boy|child|children|pupil|friend|classmate|young|happy|brother|son
kid|girl|child|children|pupil|friend|classmate|young|happy|sister|daughter
children|friend|classmate|kid|meet friends|party|birthday party|crowded|family|women|men|couple|work in pairs|folk dance club|play games
baby|child|young|son|daughter
man|men|father|dad|grandfather|uncle|businessman|old|tall|short|thin|slim|middle-aged|young|beard|moustache|bald|headmaster|headteacher|farmer|couple
woman|women|mother|mum|grandmother|aunt|headmistress|actress|blond|blonde|long hair|hair|straight|straight hair|wavy|wavy hair|brown hair|dark hair|dark|singer|famous|couple
father|dad|parent|mother|mum|family
mother|mum|parent|father|dad|family
grandparent|grandfather|grandmother|old|bald
brother|son|grandson|boy|child|children|family
sister|daughter|granddaughter|girl|child|children|family
aunt|uncle|cousin|family
teacher|teach|lesson|classroom|english|learn english|blackboard|headmistress|librarian|woman|glasses|secretary|guide
headmaster|headmistress|headteacher|school|glasses|businessman
school|go to school|classroom
librarian|library|bookcase|bookshelf|shelf|book
nurse|school nurse|doctor|hospital|vet|scientist
vet|dog|pet|doctor|take care of|pet care
scientist|science|science club|lab|experiment|doctor
chef|cook|cooking|bake|taste|barbecue|boil|heat|kitchen
cook|cooking|egg|boil|heat|oven|bake|kitchen
waiter|waitress|serve|service|order|restaurant|café
farmer|feed|farm|water|plant
singer|sing|microphone|music|festival|music club
dancer|dance|dancing|ballet club|folk dance club
actor|actress|drama|drama club|famous|magical|fashion|fashion show
policeman|policewoman|police station
businessman|bag|work
writer|write a song|study|work|hardworking|do homework|draw|learn english|secretary
study|read|read a book|do homework|work|hardworking|book|lesson
read|read a book|read comics|book|study|relax|free time
secretary|office|computer|teacher's desk
caretaker|clean|tidy up
coach|sports|football|play football|playing football
winner|prize|happy|strong
adventurer|explore|adventure|camping
hero|costume|strong
classroom|desk|student's desk|lesson
desk|student's desk|table|chair
table|coffee table|desk|dining room
teacher's desk|desk|office|computer|secretary
teacher's chair|chair|seat|armchair
chair|seat|armchair|sofa
sofa|armchair|relax|resting|rest|sitting room|comfortable|lazy|free time
library|bookcase|bookshelf|shelf
bookcase|bookshelf|shelf|cupboard|wardrobe
sports hall|gym|sports|pe|p.e.|sports centre|basketball|play basketball
sports|pe|p.e.|sports club|sports centre|football|play football|playing football|sports field
sports field|play football|playing football|sports|coach
canteen|lunch hall|lunch|dining room|kitchen|restaurant
teacher's room|meeting room|office|locker
art room|art|art club|draw|paintbrush
music room|music|music club|piano|guitar|play the piano
conference hall|meeting room|drama|drama club|film club
garden|flower|house|home|cottage|tree
playground|go to the playground|break|swing
smart board|smartboard|tablet|board|tv|watch tv|computer
whiteboard|board|smart board|smartboard|blackboard
blackboard|board|english|lesson|maths|learn english
board marker|pen|pencil|crayon|coloured pencil|chalk
pencil|pen|crayon|coloured pencil|pencil case
rubber|eraser|duster
sharpener|pencil sharpener|pencil
notebook|exercise book|workbook|book|coursebook|dictionary
book|coursebook|dictionary|workbook|notebook|exercise book|read a book|read|recipe
sheet|paper|write a song
notice board|poster|timetable
poster|art gallery|photograph|picture
timetable|day|week|weekend|weekday
day|week|weekend|weekday
school bag|bag|handbag|school material|pack
bag|handbag|pack|suitcase
bin|rubbish bin|rubbish|put the garbage out|environment club
computer|it|technology club|keyboard|video game|computer game|laptop
video game|computer game|play games|board game
clock|o'clock|half past|past|to|quarter|minute|watch
glue|bottle
light|lamp|turn on|turn off
card|flashcard|letter|birthday
microphone|sing|speak
map|continent|social studies|journey|trip
maths|maths club|calculator
circle it|colour it|letter|draw
draw|art|art club|colour it|colouring book|coloured pencil
head|face|body|hair|neck|chin|short hair
face|round|oval|square|smile|happy|head|chin|eyebrow
round|oval|square
eye|eyes|eyelash|eyebrow|look
mouth|teeth|tooth|smile|tasty
tooth|teeth|brush teeth
leg|legs|foot|feet
arm|strong|body|hand
hand|finger|raise a hand
nose|smell
ear|quiet
back|body
hair|long hair|straight|straight hair|wavy|wavy hair|curly|curly hair|blond|blonde|brown hair|dark hair|dark|short hair|girl
short hair|boy|curly|long hair
beard|moustache|bald|man
height|tall|long|short|ruler
tall|big|long|thin|slim
short|small|little|fat
thin|slim|weak
big|huge|enormous|fat|elephant
small|little|mouse
young|old|middle-aged
fat|cat|big
strong|weak
happy|smile|sad|tasty
sad|weak|cold|hungry
hungry|sad|fast food|sandwich|eat
thirsty|drink|water|glass
full|hungry|empty|eat
lazy|sofa|sleep|relax|rest|resting|good night|comfortable
cold|snowing|snowy|winter|winter holiday
hot|sunny|warm|summer
warm|hot|sunny|coffee|tea
raining|rainy|umbrella|raincoat|weather
snowing|snowy|winter|winter holiday|weather
sunny|weather|summer|sky|hot
windy|weather
weather|season|sky
season|spring|summer|autumn|winter|tree
spring|spring holiday|flower|tree|garden
summer|summer holiday|holiday|seaside|beach|coast|sandcastle|island
autumn|tree|season
seaside|coast|beach|ocean|island|lake|seagull|summer|summer holiday|holiday
sandcastle|castle|beach
winter|winter holiday
holiday|travel|trip|tourism|sightseeing
morning|in the morning|good morning|rise|evening|in the evening|good evening|sky
noon|at noon|afternoon|in the afternoon|good afternoon|sunny
night|at night|good night
evening|in the evening|good evening|rise
good night|go to bed|bed|bedroom|wake up|sleep
wake up|bed|bedroom|make the bed|go to bed
make the bed|bed|bedroom
wash|wash face|bathroom|have a shower|brush teeth|brush
wash face|bathroom|dry
brush teeth|brush|wash
brush|paintbrush|brush teeth
dry|have a shower|wash
get dressed|put on|jacket|coat|clothes|wear
have breakfast|have lunch|have dinner|eat|lunchtime|breakfast|lunch|dinner|meal|main dish|soup|starter
breakfast|lunch|dinner|meal|main dish|plate
meal|main dish|lunch|dinner|plate|fish
starter|soup|bowl|dinner
soup|bowl|boil|hot
eat|sandwich|fast food|hungry
drink|milk|glass|water|thirsty
milk|glass|dairy|bottle
glass|empty|water|cup|lemonade
cup|coffee|tea|warm
bottle|oil|plastic|water
plate|bowl|meal
lemonade|lemon|fruit juice
fruit juice|orange|lemonade
fruit|vegetable|healthy|apple|banana|pear|grape
vegetable|healthy|carrot|tomato|broccoli|potato|pepper|cucumber
healthy|fruit|vegetable|apple
apple|fruit|collect
collect|tree|apple|fruit
bean|beans|nuts|pepper
cucumber|courgette
courgette|vegetable
lettuce|spinach|salad
broccoli|cauliflower|vegetable
orange|marmalade
marmalade|jam|honey|toast
jam|toast|strawberry|marmalade
bread|toast|flour|sandwich|bake
sandwich|fast food|bread|toast
fast food|takeaway|sandwich
takeaway|fast food|bag
cake|cupcake|birthday|dessert|tart|sweet|birthday party
birthday|birthday party|gift|candle|party|surprise
party|birthday party|balloon|decorate
gift|surprise|birthday|give
sweet|dessert|biscuit|cupcake
beef|meat|chicken
fish|tuna|goldfish|whale|shark
goldfish|tuna|pet
dairy|cheese|butter|yoghurt|milk
yoghurt|dairy|bowl|dessert
sauce|spices|oil|tomato
spices|sugar|salt|flour
sugar|salt|sweet|flour
recipe|cook|book|bake
slice|cut|tomato
cut|scissors|fold|slice
mix|mash|bowl|cook
boil|cook|heat|pot|cover
boiled|egg|breakfast
menu|order|restaurant
bill|pay|pay in cash
pay|pay in cash|shop|go shopping
book a table|reserve|restaurant
kitchen|oven|fridge|cook|dishwasher
wash the dishes|kitchen|dishwasher|plate
dining room|table|dinner
bedroom|bed|good night
bathroom|toilet|wash|wash face
balcony|terrace|flat
terrace|umbrella|café|restaurant
flat|house|home|city|town|modern
home|house|cottage|farmhouse|garden|go home|roof|village
cottage|farmhouse|house|village|garden|home
farm|farmhouse|barn|village|field|animal|tractor|cow
barn|farm|house
village|town|city|house
city|town|square|modern|flat
town|street fair|shop
shop|go shopping|café|street fair|pay
street fair|festival|shop|balloon
festival|music|party
castle|tower|ancient|sandcastle
tower|take a tour|sightseeing|tour|guide|tourism
take a tour|guide|tour|sightseeing|tourism|trip|follow
ancient|historical|museum
museum|ancient|historical|art gallery
modern|city|flat
corridor|door|gate|open|close
gate|door|open
open|door|come in|go out|close|leave
come in|go out|leave|door
turn on|turn off
floor|corner|wall
roof|house|home
wall|broken
in|on|behind|in front of|near
inside|outside|home|house
top|bottom|on
near|in front of|behind
box|in
dog|pet|puppy|wolf
cat|pet|tail|whiskers|paw|take care of|pet care
rabbit|pet
tail|cat|whiskers
paw|claw|bear|foot
claw|paw|bear
beak|bird|duck|chicken|wing
bird|fly|eagle|parrot|seagull|wing|beak
seagull|bird|duck|eagle|ocean
eagle|bird|parrot
horse|donkey|ride a horse|goat
donkey|horse|animal
cow|milk|animal|farm
animal|lion|giraffe|zoo|savanna|insect|reptile|pet
zoo|giraffe|elephant|animal|savanna
savanna|giraffe|lion|elephant|zoo|hunt|animal
hunt|lion|zebra
lion|tiger|leopard|furry
elephant|big|huge|enormous|tusk
tusk|elephant
snake|reptile|crocodile
reptile|crocodile|snake
furry|bear|lion|animal
scary|dangerous|costume
gorilla|monkey
whale|shark|seal|fish
jungle|forest|tree|parrot|monkey|island
forest|tree|jungle|national park|camping
tree|plant|garden|climb a tree
flower|plant|water|garden|grow
plant|grow|garden|water|flower
grow|flower|plant
grass|field|garden
field|farm|grass|path
path|forest|garden|river
river|lake|bridge|valley|canyon
lake|river|ocean|national park|valley
valley|canyon|national park|river|lake
canyon|desert|valley
desert|sand dune|canyon|savanna
ocean|sea|coral reef|coast|beach
national park|forest|valley|river|lake
rock|sand dune
sky|cloud|weather
rise|morning|evening
run|running|fast|quick|quickly|walk
fast|quick|quickly|run|running|slow|slowly
slow|slowly
jump|active|happy|dance
active|jump|sports
swim|swimming|dive
dive|swim|swimming|coral reef
ride a bike|bike|bicycle|cycle|cycling|hire a bike|repair
hire a bike|bike|bicycle|repair
ride a horse|horse
drive|car
fly|bird|plane|fly a kite
climb|climb a tree
play football|playing football|football|coach
play the guitar|guitar|music
play the piano|piano|music room
play the violin|music
play chess|chess club
play table tennis|sports
play with marbles|marbles
marbles|ball
sing|microphone|singer|music
speak|talk|ask|shout|speak louder
talk|speak|ask|meet friends
shout|shouting|speak louder|loudly|noise|speak
noise|shout|loudly|shouting|music
quiet|be quiet|quietly
ask|speak|find|help
find|look|explore
look|find|explore|eyes
take pictures|take a photograph|camera|photograph
camera|photograph|take pictures|take a photograph
watch tv|watch cartoons|watch the video|cartoon|film club
cartoon|bear|tv|watch tv
play games|video game|computer game|sofa
relax|resting|rest|sofa|lazy|comfortable
free time|relax|read|sofa|guitar
tidy up|tidying|clean
clean|window|wash
iron|clothes|shirt
hang|clothes|t-shirt
repair|bike|bicycle
carry|box
give|gift
help|carry|grandmother
catch|play
take care of|pet care|cat|pet
freeze|cold|melt
melt|hot|freeze
shake|bottle|drink
follow|children|run
wide|path
clothes|clothing|trousers|skirt|shirt|t-shirt|wardrobe
trousers|jeans|clothes
shirt|t-shirt|jacket|sweatshirt|jumper|coat
sweatshirt|jumper|jacket|coat|shirt
coat|jacket|raincoat|sweatshirt|jumper
dress|skirt
uniform|pupil|clothes
sock|socks|shoes|boots
shoes|boots
hat|cap
glasses|sunglasses|cool
necklace|earring|earrings|ring|silver
silver|steel|metal|ring
metal|steel|silver
wooden|tree
plastic|bottle|box
bow|gift
magazine|fashion|book
fashion|fashion show|dress
bike|bicycle|scooter
plane|travel|journey|trip
travel|trip|journey|pack|plane|holiday
journey|map|car|trip
music|music club
art|art club|paintbrush
drama|drama club
technology club|computer|it
prize|sports club|winner|cup
tent|camping
barbecue|have a picnic|cook
have a picnic|basket
amusement park|playground
famous|winner|star
light|dark|white|black|blue
dark|light|black|blue
thick|thin|book
turkish|türkiye
american|america|the united states of america
british|britain|the united kingdom|england
england|the united kingdom|britain|british|scotland|wales
german|germany
iranian|iran
iraqi|iraq
japanese|japan
pakistani|pakistan
russian|russia
`;
const near=new Map<string,Set<string>>();
for(const line of LINES.trim().split('\n')){const all=line.split('|');for(const w of all){const s=near.get(w)??new Set<string>();all.forEach(x=>s.add(x));near.set(w,s);}}
// Söylenişi aynı olanlar dinleme sorusunda yan yana gelmez.
const SOUND='to|two|too;for|four;eight|ate;son|sun;meet|meat;see|sea;hour|our;write|right;wear|where;flower|flour;pair|pear;week|weak;their|there;tail|tale;one|won;red|read;blue|blew;no|know;hair|hare;by|buy|bye;board|bored;which|witch'.split(';').map(x=>x.split('|'));
const key=(s:string)=>s.trim().toLowerCase().replace(/[’‘]/g,"'");
const parts=(s:string)=>key(s).split(/[^\p{L}\p{N}']+/u).filter(Boolean);
/** Aynı soruda birlikte bulunamaz mı? "hair" ile "long hair" gibi biri ötekinin içinde olanlar da sayılır. */
export function alike(a:string,b:string):boolean{
  const x=key(a),y=key(b);if(x===y||near.get(x)?.has(y))return true;
  const p=parts(a),q=parts(b);return p.every(w=>q.includes(w))||q.every(w=>p.includes(w));
}
export const sameSound=(a:string,b:string)=>SOUND.some(g=>g.includes(key(a))&&g.includes(key(b)));
