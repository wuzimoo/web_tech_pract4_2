import 'dotenv/config';
import { connectDB, disconnectDB } from '../src/db/connect.js';
import Event from '../src/models/Event.js';
import Participant from '../src/models/Participant.js';

const FIRST_NAMES = [
  'Олександр',
  'Анна',
  'Іван',
  'Марія',
  'Дмитро',
  'Софія',
  'Максим',
  'Олена',
  'Андрій',
  'Наталія',
  'Артем',
  'Катерина',
];

const LAST_NAMES = [
  'Коваль',
  'Шевченко',
  'Бондар',
  'Ткаченко',
  'Мельник',
  'Кравченко',
  'Олійник',
  'Гриценко',
  'Лисенко',
  'Поліщук',
];

const EVENT_TOPICS = [
  'Node.js Meetup',
  'Frontend Day',
  'DevOps Workshop',
  'AI for Business',
  'Startup Pitch',
  'QA Bootcamp',
  'Cloud Conference',
  'Cybersecurity Talk',
  'Product Management',
  'Design Sprint',
];

const ORGANIZERS = ['TechHub', 'IT Cluster', 'Dev Community', 'CodeSpace', 'Open Events'];
const SOURCES = ['Instagram', 'Friends', 'Ads', 'Other'];

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomItem(list) {
  return list[randomInt(0, list.length - 1)];
}

function randomDateInRange(start, end) {
  const startTime = start.getTime();
  const endTime = end.getTime();
  const randomTime = randomInt(startTime, endTime);
  return new Date(randomTime);
}

function generateEvent(index) {
  const now = new Date();
  const from = new Date(now);
  from.setDate(now.getDate() - 30);
  const to = new Date(now);
  to.setDate(now.getDate() + 30);

  return {
    title: `${randomItem(EVENT_TOPICS)} #${index + 1}`,
    description: `Практична подія ${index + 1} з тематики ІТ та сучасної розробки.`,
    date: randomDateInRange(from, to),
    organizer: randomItem(ORGANIZERS),
  };
}

function generateParticipant(eventId, participantIndex, eventIndex) {
  const firstName = randomItem(FIRST_NAMES);
  const lastName = randomItem(LAST_NAMES);
  const emailLocal = `${firstName}.${lastName}.${eventIndex}.${participantIndex}`.toLowerCase();

  const birthStart = new Date('1970-01-01');
  const birthEnd = new Date('2006-12-31');

  return {
    eventId,
    fullName: `${firstName} ${lastName}`,
    email: `${emailLocal}@example.com`,
    birthDate: randomDateInRange(birthStart, birthEnd),
    source: randomItem(SOURCES),
  };
}

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI не задано у .env');
  }

  await connectDB(uri);
  console.log('✅ Підключено до MongoDB');

  await Participant.deleteMany({});
  await Event.deleteMany({});
  console.log('🧹 Колекції очищено');

  const eventsCount = randomInt(40, 60);
  const eventsPayload = Array.from({ length: eventsCount }, (_, index) => generateEvent(index));

  const events = await Event.insertMany(eventsPayload);

  const participantsPayload = [];
  let totalParticipants = 0;

  events.forEach((event, eventIndex) => {
    const participantsCount = randomInt(5, 25);
    totalParticipants += participantsCount;

    for (let i = 0; i < participantsCount; i += 1) {
      participantsPayload.push(generateParticipant(event._id, i + 1, eventIndex + 1));
    }
  });

  await Participant.insertMany(participantsPayload);

  console.log('📊 Seed завершено успішно');
  console.log(`- Створено events: ${events.length}`);
  console.log(`- Створено participants: ${totalParticipants}`);
}

seed()
  .catch((error) => {
    console.error('❌ Помилка seed-скрипта:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
    console.log('🛑 Підключення до MongoDB закрито');
  });
