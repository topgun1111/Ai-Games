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
bin|rubbish bin|rubbish|put the garbage out|put the rubbish out|environment club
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
monday|day|week|weekday|today|timetable
tuesday|day|week|weekday|today|timetable
wednesday|day|week|weekday|today|timetable
thursday|day|week|weekday|today|timetable
friday|day|week|weekday|today|timetable
saturday|day|week|weekend|today
sunday|day|week|weekend|today
today|day|now|at present|later|monday
now|at present|later|maybe later|clock|o'clock|half past|quarter|past|to
later|maybe later|clock|o'clock|half past|quarter|past|to
january|february|december|winter|snowing|snowy|cold|winter holiday
february|winter|snowing|snowy|cold|winter holiday|december
march|spring|april|may|flower
april|spring|raining|rainy|umbrella|may
may|spring|flower|june
june|july|august|summer|sunny|hot
july|august|summer|sunny|hot|beach|seaside|summer holiday
august|summer|sunny|hot|summer holiday
september|school bag|october|autumn
october|autumn|november|tree
november|autumn|raining|rainy|tree
december|winter|snowing|snowy|gift|winter holiday
always|every|daily|everyday|usual|often|week|day
often|sometimes|week|day|weekday
sometimes|rarely|week|day
rarely|never|week|day
never|week
daily|everyday|usual|brush teeth|brush|day|week
every|star|children|classmate|friend|member
last five minutes|time's over|clock|o'clock|half past|quarter|past|to|minute|five
time's over|clock|o'clock|minute|hurry
it's on time|clock|o'clock|come in|go to school|open|door|run|school bag
hold on|time's over|minute|quiet|be quiet|stay|stop
republic day|turkish|türkiye|children|festival|party
national sovereignty and children's day|children|turkish|türkiye|balloon|festival|party
commemoration of atatürk, youth and sports day|sports|turkish|türkiye|run
democracy and national unity day|turkish|türkiye|festival
victory day|turkish|türkiye|winner|plane
eid al-fitr|sweet|grandmother|give|visit|festival
festival of sacrifice|animal|farm|goat
beautiful|pretty|woman|dress|flower|girl
pretty|girl|flower|dress
handsome|man|men|businessman|uniform|clothes
ugly|scary|dangerous|angry|green
nice|give|help|flower|like|grandmother
good|well|great job|perfect|best|that's correct|yes, please
bad|dislike|no, thanks|wrong
well|play the violin|music|musical|great job|perfect|best
cool|trendy|sunglasses|good
great job|well|perfect|best|star|teacher
perfect|that's correct|exam|great job|star
best|prize|winner|cup|quality|special
fun|jump|active|happy|play|play games
amazing|surprise|happy|festival|excited
delicious|tasty|cake|eat|dessert|taste
calm|peaceful|relax|resting|rest|sleep|quiet|yoga
peaceful|relax|resting|rest|garden|lake|tree|calm
average|tall|short|middle-aged|men|height
my|mine|school bag|bag|own
your|yours|school bag|bag|give
his|her|hers|school bag|bag
whose|school bag|bag|his|her
yes, please|no, thanks|maybe later|maybe|serve|give|offer|want
no, thanks|maybe later|maybe|serve|give|offer|dislike
maybe later|maybe|serve|give
please|want|sorry|sweet
sorry|sad|broken
want|need|toy|teddy bear|like|happy
need|umbrella|raining|rainy|sad|cold
like|happy|ice cream|want|eat
dislike|sad|broccoli|vegetable|full
have|eat|have lunch|lunch|drink|have breakfast|have dinner|sandwich
take|apple|collect|eat|bring|fruit
bring|carry|give|lend|borrow|book|take|help
lend|borrow|give|book|take
forget|school bag|leave|go to school|chair
join|run|children|play|member|social
stay|dog|pet|sit down|quiet
wear|put on|get dressed|clothes|coat|cold|winter|hat|outfit
try on|dress|clothes|wear|go shopping
own|shoes|gift|carry
create|dress|fashion|handmade
joke|happy|party|friend|costume
experience|fly|travel|adventure|explore|adventurer
attend|attend an event|conference hall|actor|sing|hall|drama
fight|angry|shout
invite|give|birthday party|party|birthday|letter|gift
visit|come in|give|grandmother|open|door|flower
recommend|menu|waiter|order
prepare|cook|cooking|pack|cut|chef|kitchen|tidy up
i'm seven|birthday|cake|birthday party|party
have a nice day|hello|goodbye|good morning|sunny|happy
close your book|close|book|open your book|read a book
take your seat|sit down|chair|desk|student's desk|seat
repeat after me|say it again|speak|talk|teacher|teach|listen
say it again|speak|talk|listen|ask|try again
try again|say it again
match the words|word|circle it|exam
answer the question|ask|raise a hand|speak|talk
let's start the lesson|teach|teacher|lesson|blackboard|start|classroom
that's correct|good|maths|perfect
have you finished|ask|teacher|write|finish|do homework|exam
look outside|look|window|see
some|fruit|apple|basket|any
any|empty|basket
amount|water|glass|full|empty
bit|chocolate|small|slice|amount
on the top of|on|top|cat|pet
contain|lunch|sandwich|box|in
turkish|foreign language|english|blackboard|lesson
foreign language|english|learn english|speak|talk
life study|book|social studies|family
religion and morals|book|read|festival of sacrifice|eid al-fitr
word|cat|letter|match the words
double lessons|clock|o'clock|lesson|timetable
start|run|running|sports|race
finish|winner|run|running|race
assistant|secretary|help|businessman|office|computer
department|door|corridor
administration department|office|secretary|headmistress|headteacher|headmaster
organise|organisation|tidy up|tidying|bookcase|bookshelf|shelf|library
solve|find|play games|puzzle
arrange|flower|decorate|garden
attention|dangerous|careful|carefully|ask|teacher
careful|carefully|carry|serve|waitress|slowly
country|türkiye|turkish|map
nationality|turkish|children|türkiye
place|site|destination|map
site|ancient|historical|museum
destination|travel|trip|journey|map|go home
job|policeman|chef|cook|builder|nurse|doctor
role|task|family|cook|cooking|clean
task|do homework|write|sheet
focus|look|arrow
hobby|guitar|football|art|free time|music
member|children|friend|classmate|sports club|star
outfit|clothes|clothing|shirt|trousers|t-shirt|jeans
trendy|fashion|music|clothes|sunglasses|fashion show
ordinary|fancy|dress|clothes
different|star|ball|orange
general|specific|round|square
hall|conference hall|room|theatre
social|friend|talk|speak|children|meet friends|café|have breakfast
traditional|coffee|tea|carpet
brand-new|car|gift|surprise|modern
local|farmer|shop|fruit|vegetable|street fair
easily|strong|weak
ground|floor|grass|garden|bottom
bright|light|lamp|turn on|yellow
handmade|art|glass|bottle
fresh|vegetable|healthy|carrot|tomato|broccoli|fruit
home-made|jam|biscuit|house|dessert
fatty|fast food|hamburger|oil|chips|takeaway
special|surprise|star|meal|dish
put on weight|lose weight|heavy|weight
tip|pay|pay in cash|bill|money
side|chips|main dish|meal|steak|beef|meat
tasting|taste|tasty|soup|sauce|spices|bowl
quality|best|prize|star|special
mammal|cow|dog|puppy|animal|farm|pet
wild|lion|savanna|animal|dangerous|jungle|zoo
attack|wolf|hunt|dangerous|rabbit|jump|run
move|rabbit|jump|run
survive|plant|grow|desert|hot|sunny
climate|weather|season|social studies|continent|sunny|planet|world
half-term holiday|holiday|week|weekday|travel|trip|suitcase
opportunity|open|door|come in|go out
jolly|bus|trip|travel|happy|fun|holiday
including|involve|children|join|member
view|mountain|look|national park|valley|canyon
garden|plant|water|farmer|grow|flower
nice|son|boy|brother|mum|family
handsome|brother|son|father|dad|uncle|thin|slim|tall
nationality|japanese|french|american|british
wear|uniform|sweatshirt|jumper|skirt|scarf|jacket|trousers
fight|shouting|talk|speak
role|tidying|tidy up|pet care|cooking
hobby|playing football|painting|play football|play the guitar
traditional|ancient|old
jolly|tourism|journey|half-term holiday|sightseeing|summer holiday
destination|sightseeing|tourism|tour|summer holiday|spring holiday
half-term holiday|winter holiday|summer holiday|spring holiday|tourism|destination
side|bowl|plate|tasting|order
tip|service
fatty|put on weight|healthy
outfit|jumper|cap|belt|handbag
need|put on
hello|goodbye|good morning|have a nice day|friend|raise your hand|raise a hand
yes|good|that's correct|perfect|yes, please|well|no
no|bad|no, thanks|yes|dislike
stand up|sit down|chair|get up
sit down|take your seat|chair|seat|wait|stand up
listen|ear|quiet|be quiet|headphones|listen to music
look|find|eye|eyes
circle|round|ball|orange|sun|moon|planet|circle it|square|triangle|rectangle
square|rectangle|box|circle|triangle
star|night|space|good|best|favourite
heart|love|like|kind|grey|pink
rainbow|weather|sky|rainy|raining|cloudy
house|home|cottage|farmhouse|garden|roof|village|flat
teddy bear|bear|toy|brown
turtle|slow|slowly|pet|shell|reptile
hamster|mouse|pet|rabbit|animal
parrot|bird|pet
duck|goose|chick|bird|chicken|pond
goose|duck|swan|bird|chicken
chick|chicken|rooster|duck|bird|yellow
rooster|chicken|chick|hen|bird
chicken|meat|fried|lay eggs|rooster
lay eggs|nest|egg|chicken|rooster
watermelon|melon|fruit|summer
melon|watermelon|fruit|pineapple
peach|orange|apple|fruit
kiwi|fruit
pineapple|fruit|melon
lemon|sour|lemonade|yellow|orange
onion|garlic|vegetable
corn|wheat|vegetable|yellow
aubergine|vegetable|purple
peas|bean|beans|vegetable|green
ice cream|dessert|sweet|cold|cake|milkshake|frozen
chocolate|sweet|dessert|brown|bit|biscuit
cake|birthday|celebrate|dessert
school bus|bus driver|take the bus|bus stop|school|train
take the bus|bus stop|bus driver|travel|train|go to school
bus stop|train station|street
train|train station|travel|bus stop
librarian|teacher|secretary|reporter|headmistress
school nurse|doctor|dentist|vet|scientist
caretaker|sweep the floor|clean|gardener|mechanic
flag|turkish|türkiye|parade|national days|country|republic day|victory day|nationality
celebrate|party|birthday|birthday party|festival|parade|surprise
parade|republic day|national sovereignty and children's day|children|festival|line up|together
poem|letter|write a song|book|read|page|diary
tomorrow|today|day|now|later|next week
next week|week|weekend|month|tomorrow|day|later|timetable
weekend|month|week|year
month|year|week|day|timetable|always|usually
year|month|timetable|season
alphabet|word|letter|spell|english
spell|word|letter|alphabet|match the words
bag|handbag|school bag
picture|art gallery|poster|photograph|paint|painting|painter
page|paper|sheet|letter|poem
paper|page|sheet
question|ask|answer the question|answer|whose|exam
exam|answer the question|finish|homework|have you finished|circle it|write|task
homework|do homework|study|exam|write|book|house
rule|exam|good|bad|that's correct|poster|notice board|task
repeat|repeat after me|say it again|speak|talk|teacher|teach|listen
colour|colour it|colouring book|draw|crayon|coloured pencil|paint
draw|colour|paint|painting|write
paint|painter|painting|art|art club|draw|colour|picture|colour it
point to|star|show|look
raise your hand|raise a hand|ask|answer the question|hello
socks|shoes|boots|slippers
slippers|shoes|sandals|boots|foot|pink
sandals|shoes|slippers|boots|summer
pyjamas|sleep|sleepy|good night|go to bed|shirt|night
swimsuit|swim|swimming|dress|clothes
tie|suit|shirt|uniform|clothes|striped|businessman
suit|tie|businessman|handsome|uniform|jacket|man|clothes|husband
button|circle|round|clothes
raincoat|rainy|raining|jacket|umbrella
striped|shirt|t-shirt|spotted|clothes
spotted|shirt|t-shirt|striped|red|clothes
tight|loose|small|short|green|t-shirt
loose|tight|big|dress|green
take off|put on|jacket|coat|wear|get dressed|shirt|t-shirt
cloudy|weather|foggy|sky|rainy|cloud
foggy|cloudy|weather|sky
stormy|rainy|raining|weather|cloudy|windy
angry|sad|bad|fight|red
excited|happy|amazing|surprise|funny
funny|happy|joke|excited|laugh
tired|sleepy|sleep|lazy|good night|night|midnight
sleepy|sleep|tired|good night|go to bed|lazy|night
sleep|sleepy|tired|good night|go to bed|bed|sleeping bag
kind|nice|help|give|friend|sad|flower|share
clever|book|study|glasses|idea|maths|light bulb
brave|strong|dragon|hero|adventurer|fight
shy|hide|girl|long hair|quiet|whisper
love|heart|like|hug|kind|cute|red|grey|pink
hug|love|happy|smile
twins|brother|friend|boy|siblings|children|classmate|pupil
siblings|brother|sister|children|family|friend|twins|kid|child
family tree|family|grandparent|parent|tree|grandfather|grandmother|siblings
husband|wife|couple|man|woman|father|suit|handsome|uncle
wife|husband|couple|woman|man|mother|aunt|dress
cute|cat|dog|pet|puppy|love|like|kind
cousin|friend|child|boy
stairs|climb|floor|carpet
carpet|red|floor|sitting room|traditional
mirror|glass|bathroom|round
television|watch tv|watch cartoons|computer|documentary|cinema|cartoon
documentary|watch tv|television|elephant|animal|savanna|watch cartoons|film club|zoo
key|door|open|close
under|table|desk|in|on|behind|ball
next to|near|behind|in front of|between|box
between|next to|near|box|in
behind|near|next to|under
play|play games|video game|computer game|sofa|toy
idea|light|light bulb|lamp|clever|solve
light bulb|light|lamp|idea|bright|turn on|turn off
party hat|party|birthday party|birthday|cone
invitation card|letter|card|invite|like|love|postman
visit|visit grandparents|grandmother|grandparent
laptop|computer|it|technology club
printer|computer|paper|poster
speaker|loudly|noise|music|noisy
headphones|listen to music|music|listen
listen to music|headphones|music|listen|relax|free time
projector|film club|camera|cinema
dice|board game|marbles|play games
art|paint|painter|painting|draw
science|microscope|scientist|experiment|laboratory
lips|mouth|smile|red
tongue|mouth|tasty|taste|pink|red
knee|leg|legs|foot|shorts|boy
shoulder|elbow|arm|back|body|boy|t-shirt
elbow|arm|shoulder|hand|body|boy
stomach|body|boy|hungry|t-shirt
cheek|face|ear|head|chin|smile|mouth
toe|foot|feet|leg
freckles|face|smile|happy|red hair|girl
brown eyes|blue eyes|green eyes|eyes|eye|long hair|girl|face|hair|long hair|brown hair|dark hair
ponytail|hair|long hair|plaits|brown hair|dark hair|girl|neck
plaits|ponytail|long hair|girl|hair|curly hair|kid
red hair|long hair|hair|woman|red|freckles|curly hair
wash hands|wash|wash face|soap|clean|hand
soap|wash|wash hands|clean
brush hair|brush|hair|long hair|girl|purple
get up|wake up|bed|bedroom|make the bed|early|morning|go to bed|minute
early|late|on time|it's on time|clock|o'clock|morning|wake up|get up
late|early|on time|it's on time|clock|o'clock|run|hurry|past|minute
midnight|night|at night|good night|clock|o'clock|moon|evening
on time|clock|o'clock|early|late|come in|door
second|minute|clock|time's over|last five minutes|hour|watch
usually|often|always|sometimes|daily|everyday|usual|week|month|day|weekday
do exercise|sports|active|jump|dance|play|pe|gym
play tennis|play table tennis|sports|coach
play volleyball|ball|sports|play basketball
set the table|dining room|plate|dinner|table|knife|fork|waitress
sweep the floor|clean|tidy up|tidy the room|vacuum the floor|caretaker|floor
vacuum the floor|clean|sweep the floor|floor|tidy up
water the plants|water|plant|flower|gardener|gardening|grow
feed the cat|feed|cat|pet|take care of|pet care
do the laundry|washing machine|wash|clothes|clean
washing machine|do the laundry|dishwasher|oven|microwave|fridge
walk the dog|dog|pet|follow|puppy
wash the car|car|drive|clean|wash
wash the dishes|clean
tidy the room|tidy up|clean|toys
seed|plant|grow|hand|soil|nuts
soil|plant|seed|grow|ground|brown
hay|wheat|farm|yellow|feed
wheat|corn|flour|hay|field
sunflower|flower|yellow|plant|sun
fence|garden|farm|flower|wooden
pond|lake|duck|river|frog
hill|mountain|valley|grass|field|tree
mountain|hill|national park|canyon|valley|climb
scarecrow|farmer|field|farm|hat|gardener
shovel|garden|soil|gardening|plant
wool|sheep|ball|knitting|purple|lamb
lamb|sheep|goat|farm|animal|small
bee|insect|honey|fly|butterfly
butterfly|insect|fly|bee|blue
ant|insect|spider|bee|black
spider|insect|ant|scary|black
frog|amphibian|green|turtle|jump|pond
amphibian|frog|jump|reptile|pond|swim
dog|walk the dog
customer|shop assistant|shop|go shopping|pay|pay in cash|woman
shop assistant|shop|customer|greengrocer|supermarket|pay
pass|give|share|bring|salt|table
share|give|help|friend|lend|pass|join
chips|fast food|potato|fish and chips|fry|fatty
fry|cook|chips|pan|cooking|boil|heat|oven
pan|cook|fry|pot|frying|egg|cooking
pot|boil|cook|soup|pan|cover
pizza|fast food|takeaway|slice
hamburger|fast food|takeaway|sandwich|fatty
popcorn|cinema|salty
black pepper|spicy|spices|salt|black|pepper
spicy|pepper|spices|black pepper|red|hot
salty|salt|sad|taste|sugar|black pepper
sour|lemon|sad|taste|lemonade
napkin|plate|fork|knife|set the table|table
tray|cup|waiter|waitress|serve|order|service|coffee|tea|breakfast
jar|jam|bottle|honey|red
mushroom|vegetable|red
peel|potato|cut|slice|knife
grate|cheese|cut|slice
frozen|freeze|ice|cold|fresh|vegetable
bake|bakery|baker|oven|cake
pour|water|drink|glass|fill|float|add
add|mix|pour|cook|cooking
milkshake|drink|fruit juice|lemonade|dessert
wait|sit down|chair|time's over|last five minutes|minute|take your seat|late
erase|board|blackboard|clean|write|duster|rubber|teacher
whisper|talk|ask|quiet|quietly|be quiet|speak|friend
thank you|please|sorry|hand
line up|follow|children|friend|parade|together|wait|walk
together|friend|children|family|join|line up|siblings|help|love|every
calculator|maths|computer|solve|numbers
stapler|paper clip|red|school material
paper clip|stapler|school material
french|france
italian|italy
spanish|spain
chinese|china
azerbaijani|azerbaijan
brazilian|brazil
egyptian|egypt
indian|india
world|earth|map|globe|continent|planet|foreign language|language|climate
language|foreign language|speak|talk|world|english
capital|city|map|country|place|star|destination
map|country|capital
skate|ice skating|skateboard|skateboarding|scooter|shoes
skateboard|skateboarding|scooter|skate
skateboarding|skateboard|scooter|surfing
ice skating|skate|skiing|winter|shoes
skiing|ski|winter|winter holiday|snowing|mountain
ski|skiing|winter|winter holiday|snowing|mountain
surf|surfing|ocean|swim|beach|seaside
surfing|swimming|beach|surf|ocean
hiking|boots|camping|travel|mountain|walk
bowling|ball|sports|marbles
play the drums|drum|music|musical
drum|play the drums|music
violin|play the violin|guitar
trumpet|music|flute
flute|music|trumpet
robot|robotics club|computer|astronaut
robotics club|technology club|robot|science club
photography club|photograph|camera|take pictures|photographer|film club
book club|library|book|read|reading|dictionary
princess|prince|queen|dress|actress|puppet show
prince|princess|king|man|puppet show
witch|magical|magic wand|scary|costume
pirate|costume|hero|scary|captain
ghost|scary|monster|white
dragon|monster|scary|brave|crocodile|green
monster|ghost|dragon|scary|purple
mermaid|princess|swim|fish
magic wand|magical|witch|star
our|my|their|your|friend|school bag|bag|classmate|together|ours
ours|yours|theirs|mine|hers|his|our
their|our|his|her|friend|classmate|school bag|bag|theirs
theirs|ours|hers|his|yours|mine|their
go camping|camping|tent|campfire|have a picnic
campfire|fire|camping|tent|barbecue|sleeping bag|go camping
sleeping bag|sleep|camping|tent|bed|good night|go camping
torch|light|camping|lamp|bright
fire|hot|campfire|fire station|fireman
fire station|fireman|garage|fire|police station
go fishing|fishing|fish
collect stamps|collecting stamps|collect|letter|find|hobby|post office
origami|fold|bird|paper|art
puppet show|theatre|drama|drama club|actor|play games|cartoon
puzzle|do puzzles|solve|board game|play games
board game|puzzle|dice
play hide and seek|hide|tree|find|play|friend|go to the playground
hide|play hide and seek|rabbit|scary|find
skip rope|jump|active|play|sports
play hopscotch|jump|numbers|play|go to the playground
spinning top|play|toy|play with marbles|marbles
karate|fight|sports|uniform
park|garden|national park|path|playground|lake|river|tree
cinema|film club|theatre|watch cartoons|movie
theatre|drama|drama club|actor|actress|cinema|puppet show
microscope|science|science club|laboratory|experiment|telescope|scientist
laboratory|science|scientist|experiment|microscope
telescope|star|space|microscope|sky|planet
magnet|metal|red
battery|light bulb|power
thermometer|temperature|hot|cold|weather
planet|space|universe|star|earth|moon|sun
rocket|space|astronaut|satellite|fly
ice|cold|freeze|frozen|glass|iceberg
sun|sunny|hot|summer|star|weather|yellow
float|sink|duck|water|swim|swimming
sink|float|rock|water|dive
recycle|environment club|rubbish|bin|green
heavy|strong|weak|light|big|elephant|carry
light|heavy|feather
feather|bird|wing|light|write
dentist|doctor|nurse|tooth|teeth|vet|scientist
engineer|builder|mechanic|job|repair|worker
builder|engineer|job|mechanic|yellow
mechanic|repair|engineer|builder|job
painter|paint|art|art club|paintbrush|colour
baker|chef|cook|bread|bakery|bake|cooking
bakery|baker|bread|shop|café|greengrocer|supermarket|restaurant
greengrocer|shop|fruit|vegetable|local|farmer|shop assistant|apple|street fair
hairdresser|cut|hair|long hair|scissors|brush hair
tailor|dress|create|fashion|grandfather|clothes
bus driver|drive|pilot|school bus
footballer|football|play football|sports|coach|sports field
photographer|camera|photograph|take pictures|take a photograph|picture|photography club
reporter|microphone|speak|camera|singer|actress
postman|letter|post office|envelope|invitation card
gardener|farmer|gardening|garden|flower|caretaker|grow
judge|teacher|headmaster|lawyer
astronaut|space|rocket|pilot|robot
airport|plane|pilot|travel|journey|train station
factory|city|work
bank|post office|museum|pay|money
hotel|hospital|flat|city|tower
skyscraper|city|tower|flat|modern|town|hotel
stadium|sports field|sports centre|football|gym
supermarket|shop|go shopping|shop assistant
pharmacy|hospital|shop|doctor|bakery
train station|train|airport|bus stop
traffic lights|stop|red|green|street
zebra crossing|street|zebra|walk|path|traffic lights
street|zebra crossing|town|city|car|path
fountain|water|park|square
statue|museum|ancient|castle|historical
curtain|window|red|drama
microwave|oven|fridge|kitchen|dishwasher
kettle|tea|boil|hot|water
noisy|noise|shouting|shout|crowded|loudly|music
clean|sitting room|tidy up|dirty|bright
dirty|clean|rubbish|sitting room|bad
cheap|expensive|t-shirt|shop|pay|go shopping
expensive|cheap|ring|gift|silver|fancy|pay
security guard|policeman|pilot|gate|police station|caretaker
homework|sheet
knitting|wool|grandmother|scarf|jumper|armchair
baking|cooking|bake|cook
painting|art gallery|art|paint
reading|read|book|book club|magazine|board game
gardening|garden|flower|plant|water the plants
diary|book|notebook|magazine|write
evening|night|morning|midnight
have a shower|bathroom|washing
fox|wolf|dog|orange|animal
deer|goat|animal|zebra|giraffe
camel|horse|desert|animal|savanna
hippo|rhino|elephant|animal|river
rhino|hippo|elephant|horn|animal
panda|bear|koala|animal
koala|panda|bear|animal
kangaroo|jump|animal|deer
squirrel|animal|fox|nuts
hedgehog|animal|squirrel
bat|bird|fly|animal|night
owl|bird|eagle|parrot|animal
flamingo|bird|pink|parrot|animal|seagull
dolphin|whale|shark|seal|ocean|swim
octopus|whale|shark|ocean
horn|cow|goat|animal|farm|tusk|ear
shell|turtle|seashell|reptile
cave|rock|bear|canyon|mountain
nest|bird|egg|tree|lay eggs
universe|space|planet|star|sky|night|sun|earth
space|universe|night|star|sky|planet|telescope
earth|world|planet|continent|map|climate|universe
moon|night|planet|sky|star|space
satellite|space|rocket|telescope|robot
comet|star|rocket|space|sky|planet
volcano|mountain|hot|fire|rock
waterfall|river|lake|canyon|national park|rock
iceberg|ice|cold|ocean|rock|sky
passport|ticket|travel|journey|notebook|red|book
ticket|passport|cinema
ship|ocean|travel|journey|island|train
helicopter|plane|fly|pilot
sunscreen|bottle|summer|beach|soap
flying car|car|drive|fly|modern|future|toy car
`;
const near=new Map<string,Set<string>>();
for(const line of LINES.trim().split('\n')){const all=line.split('|');for(const w of all){const s=near.get(w)??new Set<string>();all.forEach(x=>s.add(x));near.set(w,s);}}
// Söylenişi aynı olanlar dinleme sorusunda yan yana gelmez.
const SOUND='to|two|too;for|four;eight|ate;son|sun;meet|meat;see|sea;hour|our;write|right;wear|where;flower|flour;pair|pear;week|weak;their|there;tail|tale;one|won;red|read;blue|blew;no|know;hair|hare;by|buy|bye;board|bored;which|witch;deer|dear;hay|hey;wait|weight;bee|be;grate|great;pass|past'.split(';').map(x=>x.split('|'));
const key=(s:string)=>s.trim().toLowerCase().replace(/[’‘]/g,"'");
const parts=(s:string)=>key(s).split(/[^\p{L}\p{N}']+/u).filter(Boolean);
/** Aynı soruda birlikte bulunamaz mı? "hair" ile "long hair" gibi biri ötekinin içinde olanlar da sayılır. */
export function alike(a:string,b:string):boolean{
  const x=key(a),y=key(b);if(x===y||near.get(x)?.has(y))return true;
  const p=parts(a),q=parts(b);return p.every(w=>q.includes(w))||q.every(w=>p.includes(w));
}
export const sameSound=(a:string,b:string)=>SOUND.some(g=>g.includes(key(a))&&g.includes(key(b)));
