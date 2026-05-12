const Comment = require('../models/Comment');

async function getComments(postId) {
  const comments = await Comment.find({ post: postId })
    .sort({ published_at: -1 })
    .lean();

  return comments.map(c => ({
    ...c,
    _id: c._id.toString(),
    post: c.post.toString(),
    author: c.author.toString()
  }));
}

async function addComment(postId, authorId, authorName, content) {
  const comment = await Comment.create({
    post: postId,
    author: authorId,
    authorName,
    content,
    published_at: new Date()
  });
  return { ...comment.toObject(), _id: comment._id.toString() };
}

async function deleteComment(id) {
  await Comment.findByIdAndDelete(id);
}

module.exports = { getComments, addComment, deleteComment };
