# Click Bait

**One button. One bluff. Ten seconds.**

The thief holds the button to crack a safe and lets go to pose as a statue. Every time a hand touches the dial it goes *click*, and that is all the guard ever learns. The guard can switch the light on once. Hands on the safe: the guard wins. A statue: the guard is fired.

So a click may be the heist, or it may be bait.

**[Play it in the browser](https://juantorres29.github.io/click-bait/)** or [watch it in under three minutes](https://www.youtube.com/watch?v=6HJpYg43KgY).

| The guard's screen | The crowd's screen, in the same second |
| --- | --- |
| ![A guard in a lit hallway next to a gallery in complete darkness with the word CLICK over it](docs/guard.png) | ![The same moment for the crowd: the thief is already posing as a statue, and a graph gives him a 50% chance of getting away](docs/crowd.png) |

## Play it

[In the browser](https://juantorres29.github.io/click-bait/), with the sound on. The space bar starts a run.

The whole game is one file of 170 KB. Saved to a disk or a USB stick, it opens with a double click, with no server, no network and nothing to install.

| | |
| --- | --- |
| Solo | You against the house, and you swap roles every round. The button is the space bar, any letter, any button of a gamepad, the screen or an arcade button wired as a key. The third lost round ends the run. |
| Two players | The two halves of one keyboard (A and L, or any letter on each side), two gamepads or the two halves of a touch screen. The first to win three rounds. |

English and Spanish.

## Made for a booth

- **Nobody needs a tutorial.** The first screen plays by itself, with captions, for whoever walks by. Each role is explained once, in two lines.
- **One button is enough.** The same button starts a run from the first screen, gets through the instructions and plays again after the results, and two at once start a duel. The booth needs no mouse and no keyboard: `npm run button` goes through the whole game that way.
- **The queue moves.** A round never lasts more than ten seconds. A solo run takes about a minute and can never pass three.
- **The crowd plays too.** A second monitor shows what the guard cannot see: the thief in the dark, the odds of getting away second by second and tonight's best runs. It is another window of the same file, so it works without Wi-Fi. With two monitors it opens on the other one.
- **It resets itself.** If somebody walks away in the middle of a run, the house asks "Still there?", waits twelve seconds, writes down what they made and goes back to the first screen.
- **It is hard to break.** A gamepad that comes unplugged lets go of its button. Shift is not a button, because five taps of it open a window in Windows. In full screen, a tap on Esc does nothing in Edge: it has to be held down.
- **No names to type, moderate or store.** Every run gets a burglar's alias: Velvet Fox, Midnight Pelican.
- **Your logo is part of the museum.** Drop a file on the game and it hangs in the golden frame. It never leaves the computer.
- **It lasts all day.** `npm run marathon` puts visitors who press the button at random in front of it, on a fast clock and with both screens open. [After three hours](docs/marathon.txt), 212 runs and 10 people who left in the middle, it used 4.8 MB, the same as after the first half hour, and the game's own work never averaged more than 0.15 milliseconds per frame.

Everything the staff needs is in one panel, *Booth setup*: the crowd's screen, full screen (or the F key), the logo and tonight's board.

## The skill

It is the mind game of a fake defuse. One side makes a noise that costs nothing. The other side has one chance to act on it, and acting on a fake is as bad as sleeping through a real one. Here it takes ten seconds and you play both sides.

At the end of a run the house tells you how it read you: how often you stay on the safe after a click, how often you jump at one, what the perfect bluff would do in those same spots, and which of the two habits is costing you rounds.

The house starts from the perfect bluff and leans towards whatever beats *you*. It does not cheat: it receives a [`PublicView`](src/rules.ts) with the clock and the sounds, the same things a person gets.

## The perfect bluff

Between two sounds nothing public happens, so a round is a chain of small matrix games, one for each click. [`equilibrium.ts`](src/equilibrium.ts) solves them from the end of the clock to the start.

The answer turned out to be simpler than the road to it. If there is still time for *k* more fakes, the thief gets away (*k* + 1) / (*k* + 3) of the time, and (*k* + 1) / (*k* + 2) once half of the safe is open. A fake takes 2.25 seconds: the two in which the light may come, and one step.

| Fakes that still fit | Safe closed | Half open |
| --- | --- | --- |
| 3 | | 4/5 |
| 2 | 3/5 | 3/4 |
| 1 | 1/2 | 2/3 |
| None | 1/3 | 1/2 |
| No time left to open it | 0 | 0 |

Ten seconds leave room for two, so the perfect thief gets away three times out of five. That is why you swap roles every round.

Nobody does better than that with a trick, and the house learns the trick. `npm run tricks` plays each of these against it:

| Somebody who always | Wins the first round | Wins over a whole run |
| --- | --- | --- |
| goes straight for the safe | 60% | 31% |
| fakes the first click and means the second | 60% | 39% |
| taps when there is no time left to open it | 0% | 0% |
| jumps at the first click, as the guard | 39% | 23% |
| never dares to look, as the guard | 41% | 16% |

The number on the crowd's screen is this same solution, read with the thief's hands in sight. It is honest: `npm run odds` stops 60,000 rounds at a random moment and compares. When the screen says 62%, the thief gets away 61% of the time.

## How it is built

TypeScript, a canvas and the Web Audio API. No engine, no image files and no recordings: the museum is drawn and every sound is made by code. During a round only the safe is sharp and bright; the clock and the heartbeat stay low, so that nobody takes them for a click in a noisy hall.

| File | What it does |
| --- | --- |
| [`rules.ts`](src/rules.ts) | One round, with nothing about screens or sounds in it |
| [`equilibrium.ts`](src/equilibrium.ts) | The perfect bluff |
| [`house.ts`](src/house.ts), [`habits.ts`](src/habits.ts) | The house: what it notices about you and how it uses it |
| [`chance.ts`](src/chance.ts), [`odds.ts`](src/odds.ts) | Who is winning, for the crowd |
| [`stage.ts`](src/stage.ts), [`art.ts`](src/art.ts), [`puppet.ts`](src/puppet.ts) | The picture. It only watches the round, so the same code draws the player's screen, the first screen and the crowd's |
| [`crowd.ts`](src/crowd.ts) | The second window |
| [`input.ts`](src/input.ts) | The button: which keys, pads and fingers count, and which ones do not |
| [`session.ts`](src/session.ts), [`board.ts`](src/board.ts) | Runs, duels and tonight's board |
| [`main.ts`](src/main.ts) | The booth: menus, rounds and results |

```
npm install
npm run dev        # play while you change it
npm test           # the rules, the house, the odds, the button and the board
npm run build      # dist/index.html, the one file
npm run button     # the whole game with nothing but the button
npm run marathon   # hours at the booth in a few minutes
npm run solve      # solve the perfect bluff again
npm run tricks     # can a trick beat the house?
npm run odds       # is the crowd's number honest?
```

The project opens in WebStorm with all of these in its run menu, plus one that debugs the game in the browser. A breakpoint in `guardPlan()`, in [`house.ts`](src/house.ts), shows everything that the house knows when it hears a click.

## License

[MIT](LICENSE). The two typefaces, Shrikhand and Barlow Condensed, are under the [SIL Open Font License](src/fonts).
