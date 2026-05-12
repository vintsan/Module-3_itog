const express = require('express')
const chalk = require('chalk')
const path = require('path')
const mongoose = require('mongoose')
const cookieParser = require('cookie-parser')
const { registerUser, loginUser } = require('./controllers/auth.controller')
const { getPosts, getPost, createPost, updatePost, deletePost } = require('./controllers/posts.controller')
const { getComments, addComment, deleteComment } = require('./controllers/comments.controller')
const { getUsers, getRoles, updateUserRole, deleteUser } = require('./controllers/users.controller')
const auth = require('./middlewares/auth')
const optionalAuth = require('./middlewares/optionalAuth')

const port = 3000
const app = express()

let ADMIN_ROLE_ID = null
let MODERATOR_ROLE_ID = null

app.set('view engine', 'ejs')
app.set('views', 'pages')

app.use(express.static(path.resolve(__dirname, 'public')))
app.use(express.json())
app.use(cookieParser())
app.use(express.urlencoded({ extended: true }))

app.use((req, res, next) => {
  res.locals.adminRoleId = ADMIN_ROLE_ID
  res.locals.moderatorRoleId = MODERATOR_ROLE_ID
  next()
})

function formatDate(date) {
  return new Date(date).toLocaleDateString('ru-RU', {
    year: 'numeric', month: 'long', day: 'numeric'
  })
}

function formatDateTime(date) {
  return new Date(date).toLocaleString('ru-RU')
}

function isAdmin(roleId) {
  return ADMIN_ROLE_ID && String(roleId) === String(ADMIN_ROLE_ID)
}

function isModOrAdmin(roleId) {
  return (ADMIN_ROLE_ID && String(roleId) === String(ADMIN_ROLE_ID)) ||
    (MODERATOR_ROLE_ID && String(roleId) === String(MODERATOR_ROLE_ID))
}

// Home page
app.get('/', optionalAuth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1
    const limit = 10
    const search = req.query.search || ''

    const result = await getPosts({ page, limit, search })

    res.render('index', {
      title: 'Блог о веб-разработке',
      user: req.user,
      posts: result.posts,
      total: result.total,
      page: result.page,
      totalPages: result.totalPages,
      search,
      formatDate,
      formatDateTime
    })
  } catch (e) {
    res.render('index', {
      title: 'Блог о веб-разработке',
      user: req.user,
      posts: [],
      total: 0,
      page: 1,
      totalPages: 0,
      search: '',
      formatDate,
      formatDateTime
    })
  }
})

// Article page
app.get('/post/:id', optionalAuth, async (req, res) => {
  try {
    const post = await getPost(req.params.id)
    if (!post) {
      return res.status(404).render('not-found', {
        title: 'Страница не найдена',
        user: req.user
      })
    }

    const comments = await getComments(req.params.id)

    res.render('post', {
      title: post.title,
      user: req.user,
      post,
      comments,
      formatDate,
      formatDateTime
    })
  } catch (e) {
    res.status(404).render('not-found', {
      title: 'Страница не найдена',
      user: req.user
    })
  }
})

// New article page (admin only)
app.get('/post', auth, async (req, res) => {
  if (!isAdmin(req.user.roleId)) {
    return res.status(403).render('forbidden', { title: 'Доступ запрещён', user: req.user })
  }

  res.render('new-post', { title: 'Новая статья', user: req.user, error: undefined })
})

app.post('/post', auth, async (req, res) => {
  if (!isAdmin(req.user.roleId)) {
    return res.status(403).render('forbidden', { title: 'Доступ запрещён', user: req.user })
  }

  try {
    const { title, image_url, content } = req.body

    if (!title || !title.trim()) {
      return res.render('new-post', { title: 'Новая статья', user: req.user, error: 'Заголовок обязателен для заполнения' })
    }

    if (!content || !content.trim()) {
      return res.render('new-post', { title: 'Новая статья', user: req.user, error: 'Текст статьи обязателен для заполнения' })
    }

    const post = await createPost({
      title: title.trim(),
      image_url: image_url ? image_url.trim() : '',
      content: content.trim(),
      author: req.user.id
    })

    res.redirect(`/post/${post._id}`)
  } catch (e) {
    res.render('new-post', { title: 'Новая статья', user: req.user, error: 'Произошла ошибка. Пожалуйста, попробуйте снова.' })
  }
})

// Edit article page (admin only)
app.get('/post/:id/edit', auth, async (req, res) => {
  if (!isAdmin(req.user.roleId)) {
    return res.status(403).render('forbidden', { title: 'Доступ запрещён', user: req.user })
  }

  try {
    const post = await getPost(req.params.id)
    if (!post) {
      return res.status(404).render('not-found', { title: 'Страница не найдена', user: req.user })
    }

    res.render('edit-post', { title: 'Редактировать статью', user: req.user, post, error: undefined })
  } catch (e) {
    res.status(404).render('not-found', { title: 'Страница не найдена', user: req.user })
  }
})

app.post('/post/:id/edit', auth, async (req, res) => {
  if (!isAdmin(req.user.roleId)) {
    return res.status(403).render('forbidden', { title: 'Доступ запрещён', user: req.user })
  }

  try {
    const { title, image_url, content } = req.body

    if (!title || !title.trim()) {
      const post = await getPost(req.params.id)
      return res.render('edit-post', { title: 'Редактировать статью', user: req.user, post, error: 'Заголовок обязателен для заполнения' })
    }

    if (!content || !content.trim()) {
      const post = await getPost(req.params.id)
      return res.render('edit-post', { title: 'Редактировать статью', user: req.user, post, error: 'Текст статьи обязателен для заполнения' })
    }

    await updatePost(req.params.id, {
      title: title.trim(),
      image_url: image_url ? image_url.trim() : '',
      content: content.trim()
    })

    res.redirect(`/post/${req.params.id}`)
  } catch (e) {
    const post = await getPost(req.params.id)
    res.render('edit-post', { title: 'Редактировать статью', user: req.user, post, error: 'Произошла ошибка. Пожалуйста, попробуйте снова.' })
  }
})

// Delete article (admin only)
app.post('/post/:id/delete', auth, async (req, res) => {
  if (!isAdmin(req.user.roleId)) {
    return res.status(403).render('forbidden', { title: 'Доступ запрещён', user: req.user })
  }

  try {
    await deletePost(req.params.id)
    res.redirect('/')
  } catch (e) {
    res.redirect('/')
  }
})

// Comments
app.post('/post/:id/comment', auth, async (req, res) => {
  try {
    const { content } = req.body
    if (!content || !content.trim()) {
      return res.redirect(`/post/${req.params.id}`)
    }

    await addComment(req.params.id, req.user.id, req.user.login, content.trim())
    res.redirect(`/post/${req.params.id}`)
  } catch (e) {
    res.redirect(`/post/${req.params.id}`)
  }
})

app.post('/comment/:id/delete', auth, async (req, res) => {
  if (!isModOrAdmin(req.user.roleId)) {
    return res.status(403).redirect('back')
  }

  try {
    await deleteComment(req.params.id)
    res.redirect('back')
  } catch (e) {
    res.redirect('back')
  }
})

// Auth pages
app.get('/login', optionalAuth, async (req, res) => {
  if (req.user) {
    return res.redirect('/')
  }

  res.render('login', { title: 'Вход', user: null, error: undefined })
})

app.post('/login', async (req, res) => {
  try {
    const token = await loginUser(req.body.login, req.body.password)
    res.cookie('token', token, { httpOnly: true })
    res.redirect('/')
  } catch (e) {
    res.render('login', { title: 'Вход', user: null, error: e.message })
  }
})

app.get('/register', optionalAuth, async (req, res) => {
  if (req.user) {
    return res.redirect('/')
  }

  res.render('register', { title: 'Регистрация', user: null, error: undefined })
})

app.post('/register', async (req, res) => {
  try {
    const { login, password, confirmPassword } = req.body

    if (!login || !login.trim()) {
      return res.render('register', { title: 'Регистрация', user: null, error: 'Логин обязателен для заполнения' })
    }

    if (!password || !password.trim()) {
      return res.render('register', { title: 'Регистрация', user: null, error: 'Пароль обязателен для заполнения' })
    }

    if (password !== confirmPassword) {
      return res.render('register', { title: 'Регистрация', user: null, error: 'Пароли не совпадают' })
    }

    const user = await registerUser(login.trim(), password.trim())
    const token = require('jsonwebtoken').sign(
      { id: user.id, login: user.login, roleId: user.roleId },
      require('./constants').JWT_SECRET,
      { expiresIn: '30d' }
    )
    res.cookie('token', token, { httpOnly: true })
    res.redirect('/')
  } catch (e) {
    res.render('register', { title: 'Регистрация', user: null, error: e.message })
  }
})

app.get('/logout', (req, res) => {
  res.cookie('token', '', { httpOnly: true })
  res.redirect('/')
})

// Users management (admin only)
app.get('/users', auth, async (req, res) => {
  if (!isAdmin(req.user.roleId)) {
    return res.status(403).render('forbidden', { title: 'Доступ запрещён', user: req.user })
  }

  try {
    const users = await getUsers()
    const allRoles = await getRoles()

    res.render('users', { title: 'Пользователи', user: req.user, users, roles: allRoles, formatDate })
  } catch (e) {
    res.render('users', { title: 'Пользователи', user: req.user, users: [], roles: [], formatDate })
  }
})

app.post('/users/:id/role', auth, async (req, res) => {
  if (!isAdmin(req.user.roleId)) {
    return res.status(403).render('forbidden', { title: 'Доступ запрещён', user: req.user })
  }

  try {
    const { roleId } = req.body
    await updateUserRole(req.params.id, roleId)
    res.redirect('/users')
  } catch (e) {
    res.redirect('/users')
  }
})

app.post('/users/:id/delete', auth, async (req, res) => {
  if (!isAdmin(req.user.roleId)) {
    return res.status(403).render('forbidden', { title: 'Доступ запрещён', user: req.user })
  }

  try {
    await deleteUser(req.params.id)
    res.redirect('/users')
  } catch (e) {
    res.redirect('/users')
  }
})

// 404
app.use((req, res) => {
  const token = req.cookies.token
  let user = null
  try {
    const jwt = require('jsonwebtoken')
    const verifyResult = jwt.verify(token, require('./constants').JWT_SECRET)
    user = { id: verifyResult.id, login: verifyResult.login, roleId: verifyResult.roleId }
  } catch (e) {}

  res.status(404).render('not-found', { title: 'Страница не найдена', user })
})

// логин и пароль подменил
mongoose.connect(
  'mongodb+srv://user:pass@cluster0.xxxxxxxx.mongodb.net/blog?appName=Cluster0'
).then(async () => {
  const Role = require('./models/Role')
  const roles = await Role.find().lean()

  if (roles.length === 0) {
    console.log(chalk.yellow('No roles found. Running seed...'))

    const bcrypt = require('bcrypt')
    const User = require('./models/User')
    const Post = require('./models/Post')
    const Comment = require('./models/Comment')

    const adminRole = await Role.create({ name: 'Администратор' })
    await Role.create({ name: 'Модератор' })
    await Role.create({ name: 'Читатель' })

    const adminHash = await bcrypt.hash('admin123', 10)
    const admin = await User.create({
      login: 'admin',
      password: adminHash,
      registered_at: new Date('2026-01-01T00:00:00.000Z'),
      role: adminRole._id
    })

    const seedPosts = [
      { title: 'Добро пожаловать в блог о веб-разработке', image_url: 'https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=800', content: 'Это первый пост в нашем блоге. Здесь мы будем делиться новостями из мира веб-разработки, обсуждать современные технологии и фреймворки.\n\nReact, Vue, Angular — все эти инструменты помогают создавать современные пользовательские интерфейсы. В этом блоге мы рассмотрим их особенности, преимущества и недостатки.\n\nСледите за обновлениями!', published_at: new Date('2026-05-01T10:00:00.000Z') },
      { title: 'Что такое React и почему он популярен', image_url: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800', content: 'React — это библиотека JavaScript для создания пользовательских интерфейсов. Разработанная Facebook, она завоевала огромную популярность благодаря своей декларативной природе и компонентному подходу.\n\nОсновные преимущества React:\n- Компонентный подход\n- Виртуальный DOM для высокой производительности\n- Огромное сообщество и экосистема\n- JSX — расширение синтаксиса JavaScript\n\nReact позволяет создавать как простые одностраничные приложения, так и сложные корпоративные системы.', published_at: new Date('2026-05-03T14:30:00.000Z') },
      { title: 'Redux: управление состоянием в React-приложениях', image_url: 'https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=800', content: 'Redux — это предсказуемый контейнер состояния для JavaScript-приложений. Вместе с React он позволяет эффективно управлять данными в больших приложениях.\n\nКлючевые концепции Redux:\n- Единое хранилище состояния (store)\n- Действия (actions) для описания изменений\n- Редьюсеры (reducers) для обработки действий\n\nRedux Thunk добавляет поддержку асинхронных действий, позволяя выполнять побочные эффекты, такие как запросы к API.', published_at: new Date('2026-05-05T09:15:00.000Z') },
      { title: 'Стилизация в React: Styled Components', image_url: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800', content: 'Styled Components — это библиотека для стилизации React-компонентов с использованием CSS-in-JS подхода. Она позволяет писать настоящий CSS прямо в JavaScript-файлах.\n\nПреимущества Styled Components:\n- Автоматическая изоляция стилей\n- Динамические стили на основе пропсов\n- Поддержка тем\n- Отсутствие конфликтов классов\n\nStyled Components делает код более модульным и удобным для поддержки.', published_at: new Date('2026-05-07T16:45:00.000Z') },
      { title: 'JSON Server: быстрый прототип REST API', image_url: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800', content: 'JSON Server — это инструмент для создания фейкового REST API за считанные секунды. Он идеально подходит для прототипирования и разработки фронтенда без необходимости писать серверную часть.\n\nВозможности JSON Server:\n- Полноценный REST API из JSON-файла\n- Поддержка пагинации, фильтрации и сортировки\n- Поддержка отношений между ресурсами\n\nПросто создайте JSON-файл с данными и запустите сервер — готово!', published_at: new Date('2026-05-09T11:20:00.000Z') }
    ]

    for (const data of seedPosts) {
      await Post.create({ ...data, author: admin._id })
    }

    const firstPost = await Post.findOne()
    await Comment.create({
      post: firstPost._id,
      author: admin._id,
      authorName: 'admin',
      content: 'Отличный старт! Ждём новых статей.',
      published_at: new Date('2026-05-01T12:00:00.000Z')
    })

    console.log(chalk.green('Seed completed'))
  }

  const allRoles = await Role.find().lean()
  const adminRole = allRoles.find(r => r.name === 'Администратор')
  const modRole = allRoles.find(r => r.name === 'Модератор')

  if (adminRole) ADMIN_ROLE_ID = adminRole._id.toString()
  if (modRole) MODERATOR_ROLE_ID = modRole._id.toString()

  console.log(chalk.green(`Roles loaded. Admin: ${ADMIN_ROLE_ID}, Moderator: ${MODERATOR_ROLE_ID}`))

  app.listen(port, () => {
    console.log(chalk.green(`Server has been started on port ${port}...`))
  })
})
