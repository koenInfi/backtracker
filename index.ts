import {
  ChatCommand,
  type ICommand,
  ReverseCommand,
  RotateCommand,
} from "./commands";
import { fireOrAim } from "./helpers";
import type { EnvironmentMessage, StepState, Vector } from "./messages";

const consoleIterator = console[Symbol.asyncIterator]();

let firstStepSeen: number = -1;

// First, announce that we are a bot
console.log("bot-start");

// Get some information about the game
const environment = await readMessage<EnvironmentMessage>("environment");

const myTeamIds = environment.Tanks.filter((tank) => !tank.IsEnemy).map(
  (tank) => tank.Id,
);

const trashTalk = [
  "I'm sure you're doing the best you can.",
  "I may have overestimated you.",
  "Is that all you've got?",
  "You call that a strategy?",
];

const enemies = environment.Tanks.filter((tank) => tank.IsEnemy).length;
const deadEnemies: number[] = [];

// Game loop, keep going forever
while (true) {
  // Read the current state of the game
  const state = await readMessage<StepState>("state");

  // Decide what you want your tank to do
  const commands: ICommand[] = [];

  const enemyTanks = state.TankScans.filter((tank) => tank.IsEnemy);

  commands.push(
    new ChatCommand(
      enemyTanks.length > 0
        ? JSON.stringify(
            enemyTanks.map((enemy) => [
              [enemy.TankId, enemy.Location.X, enemy.Location.Y],
            ]),
          )
        : trashTalk[Math.floor(Math.random() * trashTalk.length)]!,
    ),
  );

  for (const chat of state.ChatMessages) {
    if (
      myTeamIds.includes(chat.TankId) &&
      !enemyTanks.some((enemy) => enemy.TankId === chat.TankId) &&
      chat.Message.startsWith("[")
    ) {
      try {
        const data = JSON.parse(chat.Message) as [number, number, number];
        enemyTanks.push({
          TankId: data[0],
          Name: "",
          Location: { X: data[1], Y: data[2] },
          Heading: 0,
          Health: { Value: 10, Max: 10 },
          TurretHeading: 0,
          IsEnemy: false,
        });
      } catch (e) {}
    }
  }

  const destroyedEnemies = state.DestroyedTankScans.filter(
    (tank) => tank.IsEnemy,
  );
  for (const destroyedEnemy of destroyedEnemies) {
    if (!deadEnemies.includes(destroyedEnemy.TankId)) {
      deadEnemies.push(destroyedEnemy.TankId);
    }
  }

  if (firstStepSeen === -1) {
    firstStepSeen = state.Step;
  }
  const actualStep = state.Step - firstStepSeen;

  if (actualStep < 8) {
    commands.push(new RotateCommand(10));
  } else if (actualStep < 14) {
    commands.push(new ReverseCommand());
  }

  switch (actualStep % 9) {
    case 0:
    case 4:
    case 8:
      commands.push(new RotateCommand(-10));
      break;
    case 1:
    case 3:
    case 5:
    case 7:
      commands.push(
        fireOrAim(enemyTanks, state.Tank, enemies - deadEnemies.length === 1),
      );
      break;
    case 2:
    case 6:
      commands.push(new ReverseCommand());
      break;
    default:
      break;
  }

  sendCommands(commands);
}

async function readMessage<TMessage>(type: string): Promise<TMessage> {
  const line = (await consoleIterator.next()).value;

  if (line && line.startsWith(type)) {
    const json = line.slice(type.length + 1);
    return JSON.parse(json) as TMessage;
  } else {
    throw new Error(`Expected message of type ${type}, but got: ${line}`);
  }
}

function sendCommands(commands: ICommand[]): void {
  for (const command of commands) {
    console.log(command.toCommandString());
  }

  console.log("command-end");
}
