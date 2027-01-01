<?php
declare(strict_types=1);
require __DIR__ . '/home/site.php';
page_start('About', 'Free browser games for children who are learning English: listening, words, sentences, sounds and telling the time.', 'about.php');
?>
<p><?= e(site()['name']) ?> is a collection of free browser games for children who are learning English. Players listen to a sentence and do what it says: drive the taxi, make the burger, build the monster, put the word wagons in order. The site is made in Türkiye.</p>

<h2>For players</h2>
<p>Pick a game and press Play. There is nothing to install and no account. The games work on phones, tablets, computers and classroom boards. Turn the sound on, because most games ask you to listen.</p>

<h2>For parents and teachers</h2>
<ul>
<li>Most games have levels. Start with the first one if the child is new to English.</li>
<li>Many games have a two-team mode for the classroom board.</li>
<li>“Listening only” hides the written sentence. Leave it off for beginners.</li>
<li>If a game is slow on an old device, choose lower graphics on its start screen.</li>
</ul>
<p>There are no adverts, chat or links to social media. See the <a href="privacy.php">privacy page</a> for what the site stores.</p>

<h2>For teachers in Türkiye</h2>
<p>There is a separate part for grades 1 to 5, arranged by the units of the Turkish curriculum: <a href="turkiye/ogretmenler/" lang="tr" hreflang="tr">Öğretmenler için</a>.</p>

<h2>Voices</h2>
<p>The voices in the games are made by a computer.</p>
<?php
contact('Did a word sound wrong, or did a game not open? Write to us:');
page_end();
