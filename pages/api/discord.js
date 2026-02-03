// API endpoint to execute Discord selfbot commands
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { token, command, channelId, params } = req.body;

  if (!token) {
    return res.status(400).json({ error: 'Discord token required' });
  }

  try {
    // Execute command based on type
    switch (command) {
      case 'sendMessage':
        const msgResult = await fetch(`https://discord.com/api/v9/channels/${channelId}/messages`, {
          method: 'POST',
          headers: {
            'Authorization': token,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ content: params.message })
        });
        const msgData = await msgResult.json();
        return res.status(200).json({ success: true, data: msgData });

      case 'getMessages':
        const getResult = await fetch(`https://discord.com/api/v9/channels/${channelId}/messages?limit=50`, {
          method: 'GET',
          headers: { 'Authorization': token }
        });
        const messages = await getResult.json();
        return res.status(200).json({ success: true, messages });

      case 'deleteMessages':
        const deletePromises = params.messageIds.map(id =>
          fetch(`https://discord.com/api/v9/channels/${channelId}/messages/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': token }
          })
        );
        await Promise.all(deletePromises);
        return res.status(200).json({ success: true, deleted: params.messageIds.length });

      case 'addReaction':
        await fetch(`https://discord.com/api/v9/channels/${channelId}/messages/${params.messageId}/reactions/${encodeURIComponent(params.emoji)}/@me`, {
          method: 'PUT',
          headers: { 'Authorization': token }
        });
        return res.status(200).json({ success: true });

      case 'getUser':
        const userResult = await fetch(`https://discord.com/api/v9/users/@me`, {
          method: 'GET',
          headers: { 'Authorization': token }
        });
        const userData = await userResult.json();
        return res.status(200).json({ success: true, user: userData });

      case 'getGuilds':
        const guildsResult = await fetch(`https://discord.com/api/v9/users/@me/guilds`, {
          method: 'GET',
          headers: { 'Authorization': token }
        });
        const guilds = await guildsResult.json();
        return res.status(200).json({ success: true, guilds });

      case 'createChannel':
        const channelResult = await fetch(`https://discord.com/api/v9/guilds/${params.guildId}/channels`, {
          method: 'POST',
          headers: {
            'Authorization': token,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: params.name,
            type: 0 // Text channel
          })
        });
        const channel = await channelResult.json();
        return res.status(200).json({ success: true, channel });

      case 'deleteChannel':
        await fetch(`https://discord.com/api/v9/channels/${params.channelId}`, {
          method: 'DELETE',
          headers: { 'Authorization': token }
        });
        return res.status(200).json({ success: true });

      case 'dmUser':
        // Create DM channel first
        const dmResult = await fetch(`https://discord.com/api/v9/users/@me/channels`, {
          method: 'POST',
          headers: {
            'Authorization': token,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ recipient_id: params.userId })
        });
        const dmChannel = await dmResult.json();
        
        // Send message
        await fetch(`https://discord.com/api/v9/channels/${dmChannel.id}/messages`, {
          method: 'POST',
          headers: {
            'Authorization': token,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ content: params.message })
        });
        return res.status(200).json({ success: true });

      default:
        return res.status(400).json({ error: 'Unknown command' });
    }
  } catch (error) {
    console.error('API Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
