const mongoose = require('mongoose')
const bcrypt = require('bcrypt')
const Role = require('./models/Role')
const User = require('./models/User')
const Post = require('./models/Post')
const Comment = require('./models/Comment')

const seedData = [
  {
    title: 'Добро пожаловать в блог о веб-разработке',
    image_url: 'https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=800',
    content: 'Это первый пост в нашем блоге. Здесь мы будем делиться новостями из мира веб-разработки, обсуждать современные технологии и фреймворки.\n\nReact, Vue, Angular — все эти инструменты помогают создавать современные пользовательские интерфейсы. В этом блоге мы рассмотрим их особенности, преимущества и недостатки.\n\nСледите за обновлениями!',
    published_at: new Date('2026-05-01T10:00:00.000Z')
  },
  {
    title: 'Что такое React и почему он популярен',
    image_url: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800',
    content: 'React — это библиотека JavaScript для создания пользовательских интерфейсов. Разработанная Facebook, она завоевала огромную популярность благодаря своей декларативной природе и компонентному подходу.\n\nОсновные преимущества React:\n- Компонентный подход\n- Виртуальный DOM для высокой производительности\n- Огромное сообщество и экосистема\n- JSX — расширение синтаксиса JavaScript\n\nReact позволяет создавать как простые одностраничные приложения, так и сложные корпоративные системы.',
    published_at: new Date('2026-05-03T14:30:00.000Z')
  },
  {
    title: 'Redux: управление состоянием в React-приложениях',
    image_url: 'https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=800',
    content: 'Redux — это предсказуемый контейнер состояния для JavaScript-приложений. Вместе с React он позволяет эффективно управлять данными в больших приложениях.\n\nКлючевые концепции Redux:\n- Единое хранилище состояния (store)\n- Действия (actions) для описания изменений\n- Редьюсеры (reducers) для обработки действий\n\nRedux Thunk добавляет поддержку асинхронных действий, позволяя выполнять побочные эффекты, такие как запросы к API.',
    published_at: new Date('2026-05-05T09:15:00.000Z')
  },
  {
    title: 'Стилизация в React: Styled Components',
    image_url: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800',
    content: 'Styled Components — это библиотека для стилизации React-компонентов с использованием CSS-in-JS подхода. Она позволяет писать настоящий CSS прямо в JavaScript-файлах.\n\nПреимущества Styled Components:\n- Автоматическая изоляция стилей\n- Динамические стили на основе пропсов\n- Поддержка тем\n- Отсутствие конфликтов классов\n\nStyled Components делает код более модульным и удобным для поддержки.',
    published_at: new Date('2026-05-07T16:45:00.000Z')
  },
  {
    title: 'JSON Server: быстрый прототип REST API',
    image_url: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800',
    content: 'JSON Server — это инструмент для создания фейкового REST API за считанные секунды. Он идеально подходит для прототипирования и разработки фронтенда без необходимости писать серверную часть.\n\nВозможности JSON Server:\n- Полноценный REST API из JSON-файла\n- Поддержка пагинации, фильтрации и сортировки\n- Поддержка отношений между ресурсами\n\nПросто создайте JSON-файл с данными и запустите сервер — готово!',
    published_at: new Date('2026-05-09T11:20:00.000Z')
  }
]

async function seed() {
  try {
    await mongoose.connect('mongodb://localhost:27017/blog')
    console.log('Connected to MongoDB')

    // Clear existing data
    await Role.deleteMany({})
    await User.deleteMany({})
    await Post.deleteMany({})
    await Comment.deleteMany({})

    // Create roles
    const adminRole = await Role.create({ name: 'Администратор' })
    const modRole = await Role.create({ name: 'Модератор' })
    const readerRole = await Role.create({ name: 'Читатель' })
    console.log('Roles created')

    // Create admin user
    const adminHash = await bcrypt.hash('admin123', 10)
    const admin = await User.create({
      login: 'admin',
      password: adminHash,
      registered_at: new Date('2026-01-01T00:00:00.000Z'),
      role: adminRole._id
    })
    console.log('Admin user created (admin / admin123)')

    // Create posts
    for (const data of seedData) {
      await Post.create({
        ...data,
        author: admin._id
      })
    }
    console.log('Posts created')

    // Add a sample comment
    const firstPost = await Post.findOne()
    await Comment.create({
      post: firstPost._id,
      author: admin._id,
      authorName: 'admin',
      content: 'Отличный старт! Ждём новых статей.',
      published_at: new Date('2026-05-01T12:00:00.000Z')
    })
    console.log('Sample comment created')

    console.log('Seed completed successfully!')
    process.exit(0)
  } catch (e) {
    console.error('Seed error:', e)
    process.exit(1)
  }
}

seed()
