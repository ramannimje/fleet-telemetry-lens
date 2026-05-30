import os
from llama_index import VectorStoreIndex, SimpleDirectoryReader, StorageContext, ServiceContext
from llama_index.vector_stores import PGVectorStore
from llama_index.embeddings import OpenAIEmbedding

KB_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "knowledge_base")
PGVECTOR_URL = os.getenv("PGVECTOR_URL")

if PGVECTOR_URL:
    vector_store = PGVectorStore.from_params(database_url=PGVECTOR_URL, table_name="rag_vectors")
    storage_context = StorageContext.from_defaults(vector_store=vector_store)
else:
    storage_context = StorageContext.from_defaults()

service_context = ServiceContext.from_defaults(embed_model=OpenAIEmbedding())

if os.path.isdir(KB_PATH):
    docs = SimpleDirectoryReader(KB_PATH).load_data()
    index = VectorStoreIndex.from_documents(docs, storage_context=storage_context, service_context=service_context)
else:
    index = VectorStoreIndex([], storage_context=storage_context, service_context=service_context)

async def query_rag(query: str) -> str:
    response = index.as_query_engine().query(query)
    return str(response)
