const Post = require('../models/Post');

async function getPosts({ page = 1, limit = 10, search = '' }) {
  const query = {};

  if (search) {
    query.title = { $regex: search, $options: 'i' };
  }

  const total = await Post.countDocuments(query);
  const posts = await Post.find(query)
    .sort({ published_at: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  const postsWithMeta = await Promise.all(posts.map(async (p) => {
    const Comment = require('../models/Comment');
    const commentCount = await Comment.countDocuments({ post: p._id });
    return {
      ...p,
      _id: p._id.toString(),
      commentsCount: commentCount
    };
  }));

  return {
    posts: postsWithMeta,
    total,
    page,
    totalPages: Math.ceil(total / limit)
  };
}

async function getPost(id) {
  const post = await Post.findById(id).lean();
  if (!post) return null;
  return { ...post, _id: post._id.toString() };
}

async function createPost(data) {
  const post = await Post.create({
    title: data.title,
    image_url: data.image_url || '',
    content: data.content,
    published_at: new Date(),
    author: data.author
  });
  return { ...post.toObject(), _id: post._id.toString() };
}

async function updatePost(id, data) {
  const post = await Post.findByIdAndUpdate(id, {
    title: data.title,
    image_url: data.image_url,
    content: data.content
  }, { new: true }).lean();
  return post ? { ...post, _id: post._id.toString() } : null;
}

async function deletePost(id) {
  const Comment = require('../models/Comment');
  await Comment.deleteMany({ post: id });
  await Post.findByIdAndDelete(id);
}

module.exports = { getPosts, getPost, createPost, updatePost, deletePost };
