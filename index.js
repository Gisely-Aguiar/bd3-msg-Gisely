const express = require('express');
const ejs = require('ejs');
const http = require('http');
const path = require('path');
const socketIO = require('socket.io');
const mongoose = require('mongoose');

const app = express();
const server = http.createServer(app);
const io = socketIO(server);

// Configuração de arquivos estáticos e views
app.use(express.static(path.join(__dirname, 'public')));
app.set('views', path.join(__dirname, 'public'));
app.engine('html', ejs.renderFile);

// Rota principal renderiza o HTML do chat
app.get('/', (req, res) => {
    res.render('index.html');
});

// Conexão com o MongoDB
function connectDB() {
    const dbUrl = 'mongodb+srv://mweishaupt13:mypass13@modafocacluster.6sxzroj.mongodb.net/chatDB'; // Substitua "chatDB" pelo nome do seu banco se quiser
    mongoose.connect(dbUrl, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
    });

    mongoose.connection.on('error', console.error.bind(console, 'Erro na conexão com o MongoDB:'));
    mongoose.connection.once('open', () => {
        console.log('✅ Conectado ao MongoDB com sucesso!');
    });
}

connectDB();

// Modelo de mensagem
const Message = mongoose.model('Message', {
    usuario: String,
    data_hora: Date,
    mensagem: String
});

// Quando um cliente se conecta
io.on('connection', async (socket) => {
    console.log('🔗 Novo usuário conectado:', socket.id);

    // Busca mensagens do banco e envia para o cliente, ordenadas da mais recente para a mais antiga
    try {
        const messages = await Message.find().sort({ data_hora: -1 }).limit(100); // limita para não sobrecarregar
        socket.emit('previousMessage', messages);
    } catch (err) {
        console.error('Erro ao buscar mensagens:', err);
    }

    // Quando o cliente envia uma mensagem
    socket.on('sendMessage', async (data) => {
        try {
            const novaMensagem = new Message({
                usuario: data.usuario,
                data_hora: new Date(data.data_hora), // garante que é um tipo Date
                mensagem: data.mensagem
            });

            await novaMensagem.save();
            console.log('💬 Mensagem salva no banco:', novaMensagem);

            // Envia a mensagem para todos os outros clientes conectados
            socket.broadcast.emit('receivedMessage', novaMensagem);
        } catch (err) {
            console.error('Erro ao salvar mensagem:', err);
        }
    });
});

// Inicia o servidor
server.listen(3000, () => {
    console.log('🚀 Servidor rodando em: http://localhost:3000');
});
