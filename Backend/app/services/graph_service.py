
from typing import Any


def find_related_entities(entities: dict[str, Any]) -> dict:
    """
    Build a simple entity graph from extracted message entities.
    Only creates relationships supported by the same message.
    """

    entity_types = [
        "phone_numbers",
        "bank_accounts",
        "urls",
        "amounts"
    ]

    related_entities = []
    relationships = []

    for entity_type in entity_types:
        values = entities.get(entity_type, []) or []

        for value in values:
            if not value:
                continue

            related_entities.append({
                "entity_type": entity_type,
                "value": str(value),
                "source": "extracted_text"
            })

    # Entities appearing in the same message share
    # a message-level association, not a verified real-world link.
    if len(related_entities) > 1:
        for entity in related_entities:
            relationships.append({
                "source": entity["value"],
                "target": "message",
                "relationship_type": "mentioned_in_same_message",
                "evidence": "Both entities were extracted from the same message."
            })

    return {
        "entity_status": (
            "AVAILABLE" if related_entities else "INSUFFICIENT"
        ),
        "related_entities": related_entities,
        "relationships": relationships,
        "findings": [
            "Entities were extracted from the same message.",
            "Message-level association does not prove a real-world relationship."
        ] if related_entities else [
            "No entities available for network analysis."
        ]
    }
