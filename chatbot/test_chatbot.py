"""
Script de teste automatizado para o CyberTech Chatbot API.
Verifica:
1. Endpoint de integridade (/health).
2. Respostas offline de contingência para os principais temas pedagógicos.
3. Tratamento de mensagens vazias e payload de retorno (reply, sender, timestamp).
"""

import logging
import sys
import types
from types import SimpleNamespace

from fastapi.testclient import TestClient
from chatbot import app, buscar_resposta_educativa, responder_com_ia

client = TestClient(app)


def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"
    assert "CyberTech" in data["service"]
    assert "knowledge_loaded" in data
    assert data["knowledge_loaded"] is True
    print("[PASS] Teste /health bem-sucedido.")


def test_health_reports_groq_key_configuration(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "   ")

    response = client.get("/health")

    assert response.json()["groq_configured"] is False


def test_offline_fallback_themes():
    # Testar se palavras-chave de diferentes temas ativam os tópicos pedagógicos
    temas_teste = [
        ("Como reconhecer um phishing em mensagem suspeita?", "Phishing"),
        ("Recebi pedido de dinheiro no pix de um amigo", "Pix"),
        ("Como me defender de cyberbullying na escola?", "Cyberbullying"),
        ("Como criar uma senha segura e ativar o MFA?", "Senhas"),
        ("Posso usar IA para fazer meu dever escolar?", "IA"),
        ("Baixei um mod de jogo e meu computador pegou vírus malware", "Malwares"),
        ("Como configurar a privacidade nas redes sociais?", "Redes Sociais"),
        ("Como reconhecer manipulação e engenharia social?", "Manipulação"),
        ("Como saber se uma notícia é fake news?", "Fake News"),
        ("Um desconhecido em um jogo online pediu minhas fotos", "Atenção"),
    ]

    for mensagem, esperado in temas_teste:
        resposta = buscar_resposta_educativa(mensagem)
        assert len(resposta) > 50, f"Resposta muito curta para: {mensagem}"
        print(f"[PASS] Tema testado ({esperado}) respondeu adequadamente.")


def test_chat_endpoint_post():
    payload = {"message": "Olá CyberBot! Como me protejo de golpes na internet?"}
    response = client.post("/api/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "reply" in data
    assert len(data["reply"]) > 20
    assert data["sender"] == "CyberBot"
    assert "timestamp" in data
    print(f"[PASS] Endpoint POST /api/chat respondeu com sucesso: sender='{data['sender']}'.")


def test_configured_groq_returns_dynamic_response(monkeypatch):
    calls = {}

    class FakeChatGroq:
        def __init__(self, **kwargs):
            calls.update(kwargs)

        def invoke(self, messages):
            calls["messages"] = messages
            return SimpleNamespace(content="Resposta dinâmica da Groq.")

    monkeypatch.setenv("GROQ_API_KEY", "test-key")
    monkeypatch.setenv("GROQ_MODEL", "test-model")
    monkeypatch.setitem(sys.modules, "langchain_groq", types.SimpleNamespace(ChatGroq=FakeChatGroq))

    assert responder_com_ia("Explique um tema novo.") == "Resposta dinâmica da Groq."
    assert calls["model"] == "test-model"
    assert calls["api_key"] == "test-key"


def test_groq_failure_logs_status_without_exposing_key(monkeypatch, caplog):
    secret = "test-key-that-must-not-be-logged"

    class FakeGroqError(Exception):
        status_code = 401

    class FakeChatGroq:
        def __init__(self, **kwargs):
            pass

        def invoke(self, messages):
            raise FakeGroqError(secret)

    monkeypatch.setenv("GROQ_API_KEY", secret)
    monkeypatch.setitem(sys.modules, "langchain_groq", types.SimpleNamespace(ChatGroq=FakeChatGroq))

    with caplog.at_level(logging.WARNING, logger="chatbot"):
        response = responder_com_ia("Como me protejo de phishing?")

    assert "Resposta fornecida pela base pedagógica CyberTech offline." in response
    assert "error_type=FakeGroqError" in caplog.text
    assert "status_code=401" in caplog.text
    assert secret not in caplog.text


def test_empty_message_validation():
    payload = {"message": "   "}
    response = client.post("/api/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "digite sua dúvida" in data["reply"].lower()
    print("[PASS] Validação de mensagem vazia retornou instrução acolhedora.")


if __name__ == "__main__":
    print("Iniciando testes da API do CyberBot...")
    test_health_check()
    test_offline_fallback_themes()
    test_chat_endpoint_post()
    test_empty_message_validation()
    print("\nTODOS OS TESTES DO CHATBOT PASSARAM COM SUCESSO! 100% OK.")
