"""
Script de teste automatizado para o CyberTech Chatbot API.
Verifica:
1. Endpoints de integridade (/health e /).
2. Respostas offline de contingência para os principais temas pedagógicos.
3. Integração com Groq (modelo padrão, modelo customizado, chaves placeholder e tratamento seguro de erros).
4. Tratamento de mensagens vazias, payloads inválidos e carregamento de conteúdo.
"""

import logging
import os
import sys
import types
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from groq import GroqError

from chatbot import (
    DEFAULT_GROQ_MODEL,
    SYSTEM_INSTRUCTIONS,
    _carregar_conteudo_educativo,
    _normalizar_texto,
    app,
    buscar_resposta_educativa,
    responder_com_ia,
)

client = TestClient(app)


def test_health_check():
    for path in ("/health", "/"):
        response = client.get(path)
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "online"
        assert "CyberTech" in data["service"]
        assert "knowledge_loaded" in data
        assert data["knowledge_loaded"] is True
    print("[PASS] Teste /health bem-sucedido.")


def test_health_reports_groq_key_configuration(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "   ")
    assert client.get("/health").json()["groq_configured"] is False

    monkeypatch.setenv("GROQ_API_KEY", "troque-pela-sua-chave-do-groq")
    assert client.get("/health").json()["groq_configured"] is False

    monkeypatch.setenv("GROQ_API_KEY", "gsk_valid_test_key")
    assert client.get("/health").json()["groq_configured"] is True


def test_offline_fallback_themes():
    # Verifica se cada tema aciona especificamente o tópico pedagógico esperado
    temas_teste = [
        ("Como reconhecer um phishing em mensagem suspeita?", "Phishing"),
        ("Recebi pedido de dinheiro no pix de um amigo", "Pix"),
        ("Como me defender de cyberbullying na escola?", "Cyberbullying"),
        ("Como criar uma senha segura e ativar o MFA?", "Senhas"),
        ("Posso usar IA para fazer meu dever escolar?", "IA"),
        ("Baixei um mod de jogo e meu computador pegou vírus malware", "Malwares"),
        ("Como configurar a privacidade nas redes sociais?", "Redes Sociais"),
        ("Como reconhecer manipulação e engenharia social?", "Engenharia Social"),
        ("Como saber se uma notícia é fake news?", "Fake News"),
        ("Um desconhecido em um jogo online pediu minhas fotos", "Assédio"),
    ]

    for mensagem, esperado in temas_teste:
        resposta = buscar_resposta_educativa(mensagem)
        assert len(resposta) > 50, f"Resposta muito curta para: {mensagem}"
        assert _normalizar_texto(esperado) in _normalizar_texto(resposta), (
            f"Tema '{esperado}' não correspondeu à resposta para: {mensagem}"
        )
        assert "Não encontrei uma resposta específica" not in resposta
        print(f"[PASS] Tema testado ({esperado}) respondeu adequadamente.")


def test_offline_fallback_does_not_match_keyword_inside_another_word():
    resposta = buscar_resposta_educativa(
        "Qual guia de viagem para a Serra da Mantiqueira você recomenda?"
    )

    assert "Uso Inteligente e Ético da IA nos Estudos" not in resposta
    assert "Não encontrei uma resposta específica" in resposta


def test_offline_fallback_matches_accents_and_prefers_specific_topics():
    resposta = buscar_resposta_educativa("Como evitar uma promoção falsa?")

    assert "Golpes Digitais" in resposta


def test_offline_fallback_returns_generic_guidance_on_tie():
    # "phishing" (108) e "bullying" (108) empatam exatamente em especificidade
    resposta = buscar_resposta_educativa("Diferença entre phishing e bullying")

    assert "Não encontrei uma resposta específica" in resposta


def test_carregar_conteudo_educativo_handles_missing_and_io_error(tmp_path, monkeypatch):
    missing_file = tmp_path / "inexistente.txt"
    assert _carregar_conteudo_educativo(missing_file) == ""

    existing_file = tmp_path / "conteudo.txt"
    existing_file.write_text("Conteúdo válido", encoding="utf-8")
    assert _carregar_conteudo_educativo(existing_file) == "Conteúdo válido"

    def raise_os_error(*args, **kwargs):
        raise OSError("permission denied")

    monkeypatch.setattr(Path, "read_text", raise_os_error)
    assert _carregar_conteudo_educativo(existing_file) == ""


def test_chat_endpoint_post():
    with patch.dict(os.environ, {"GROQ_API_KEY": ""}):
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
    question = "Qual guia de viagem para a Serra da Mantiqueira você recomenda?"

    class FakeChatGroq:
        def __init__(self, **kwargs):
            calls.update(kwargs)

        def invoke(self, messages):
            calls["messages"] = messages
            return SimpleNamespace(content="  Resposta dinâmica da Groq.  ")

    monkeypatch.setenv("GROQ_API_KEY", "test-key")
    monkeypatch.setenv("GROQ_MODEL", " ")
    monkeypatch.setitem(sys.modules, "langchain_groq", types.SimpleNamespace(ChatGroq=FakeChatGroq))

    response = client.post("/api/chat", json={"message": question})

    assert response.status_code == 200
    assert response.json()["reply"] == "Resposta dinâmica da Groq."
    assert calls["model"] == DEFAULT_GROQ_MODEL
    assert calls["api_key"] == "test-key"
    assert calls["reasoning_format"] == "hidden"
    assert len(calls["messages"]) == 1
    assert calls["messages"][0][0] == "human"
    assert SYSTEM_INSTRUCTIONS in calls["messages"][0][1]
    assert calls["messages"][0][1].endswith(f"Dúvida do usuário: {question}")


def test_configured_groq_respects_custom_model(monkeypatch):
    calls = {}

    class FakeChatGroq:
        def __init__(self, **kwargs):
            calls.update(kwargs)

        def invoke(self, messages):
            return SimpleNamespace(content="Resposta com modelo customizado.")

    monkeypatch.setenv("GROQ_API_KEY", "test-key")
    monkeypatch.setenv("GROQ_MODEL", "llama-3.1-8b-instant")
    monkeypatch.setitem(sys.modules, "langchain_groq", types.SimpleNamespace(ChatGroq=FakeChatGroq))

    reply = responder_com_ia("O que é MFA?")

    assert reply == "Resposta com modelo customizado."
    assert calls["model"] == "llama-3.1-8b-instant"


def test_groq_failure_logs_status_without_exposing_key(monkeypatch, caplog):
    secret = "test-key-that-must-not-be-logged"
    question = "Qual guia de viagem para a Serra da Mantiqueira você recomenda?"

    class FakeGroqError(GroqError):
        status_code = 401

    class FakeChatGroq:
        def __init__(self, **kwargs):
            pass

        def invoke(self, messages):
            raise FakeGroqError(secret)

    monkeypatch.setenv("GROQ_API_KEY", secret)
    monkeypatch.setitem(sys.modules, "langchain_groq", types.SimpleNamespace(ChatGroq=FakeChatGroq))

    with caplog.at_level(logging.WARNING, logger="chatbot"):
        response = client.post("/api/chat", json={"message": question})

    reply = response.json()["reply"]
    assert "Não encontrei uma resposta específica" in reply
    assert "Uso Inteligente e Ético da IA nos Estudos" not in reply
    assert "Resposta fornecida pela base pedagógica CyberTech offline." in reply
    assert "error_type=FakeGroqError" in caplog.text
    assert "status_code=401" in caplog.text
    assert secret not in caplog.text


def test_groq_failure_extracts_nested_response_status_and_unknown(monkeypatch, caplog):
    class NestedResponseError(GroqError):
        def __init__(self, code):
            super().__init__("rate limited")
            self.response = SimpleNamespace(status_code=code)

    class FakeChatGroq:
        def __init__(self, **kwargs):
            pass

        def invoke(self, messages):
            raise NestedResponseError(429)

    monkeypatch.setenv("GROQ_API_KEY", "test-key")
    monkeypatch.setitem(sys.modules, "langchain_groq", types.SimpleNamespace(ChatGroq=FakeChatGroq))

    with caplog.at_level(logging.WARNING, logger="chatbot"):
        reply = responder_com_ia("Qual guia de viagem?")

    assert "status_code=429" in caplog.text
    assert "Resposta fornecida pela base pedagógica CyberTech offline." in reply


def test_missing_and_placeholder_key_use_explicit_offline_response(monkeypatch):
    for key_value in ("  ", "troque-pela-sua-chave-do-groq"):
        monkeypatch.setenv("GROQ_API_KEY", key_value)
        response = responder_com_ia("Qual guia de viagem para a Serra da Mantiqueira?")
        assert "Não encontrei uma resposta específica" in response
        assert "Resposta fornecida pela base pedagógica CyberTech offline." in response


def test_non_groq_exception_is_not_hidden_by_fallback(monkeypatch):
    class FakeChatGroq:
        def __init__(self, **kwargs):
            pass

        def invoke(self, messages):
            raise RuntimeError("unexpected programming error")

    monkeypatch.setenv("GROQ_API_KEY", "test-key")
    monkeypatch.setitem(sys.modules, "langchain_groq", types.SimpleNamespace(ChatGroq=FakeChatGroq))

    with pytest.raises(RuntimeError, match="unexpected programming error"):
        responder_com_ia("Pergunta arbitrária")


def test_empty_message_validation():
    payload = {"message": "   "}
    response = client.post("/api/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "digite sua dúvida" in data["reply"].lower()
    print("[PASS] Validação de mensagem vazia retornou instrução acolhedora.")


def test_invalid_payload_returns_422():
    response = client.post("/api/chat", json={})
    assert response.status_code == 422


if __name__ == "__main__":
    print("Iniciando testes da API do CyberBot...")
    test_health_check()
    test_offline_fallback_themes()
    test_chat_endpoint_post()
    test_empty_message_validation()
    print("\nTODOS OS TESTES DO CHATBOT PASSARAM COM SUCESSO! 100% OK.")
