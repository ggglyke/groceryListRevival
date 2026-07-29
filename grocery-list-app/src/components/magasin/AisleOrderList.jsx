import React from "react";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";
import { FaBars, FaChevronUp, FaChevronDown } from "react-icons/fa";

export default function AisleOrderList({ aisles, onDragEnd, onMove }) {
  const lastIndex = (aisles?.length || 0) - 1;

  return (
    <div className="aisle-order">
      <p className="text-small text-muted">
        Changez l'ordre des rayons par glisser-déposer, ou avec les flèches
        monter / descendre. L'ordre des rayons détermine l'ordre d'affichage des
        produits dans vos listes.
      </p>
      <p className="fw-bold">Liste des rayons :</p>

      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="droppable-1">
          {(provided) => (
            <ul
              className="list-group"
              ref={provided.innerRef}
              {...provided.droppableProps}
            >
              {aisles && aisles.length > 0 ? (
                aisles.map((aisle, index) => (
                  <Draggable
                    key={aisle._id}
                    draggableId={"draggable-" + aisle._id}
                    index={index}
                  >
                    {(provided, snapshot) => (
                      <li
                        className="list-group-item d-flex justify-content-between align-items-center"
                        style={{ transition: "all 0.2s ease" }}
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                      >
                        {aisle.title}
                        <div className="aisle-order__controls">
                          {onMove && (
                            <div className="aisle-order__arrows">
                              <button
                                type="button"
                                className="aisle-order__arrow"
                                onClick={() => onMove(index, -1)}
                                disabled={index === 0}
                                aria-label={`Monter ${aisle.title}`}
                              >
                                <FaChevronUp />
                              </button>
                              <button
                                type="button"
                                className="aisle-order__arrow"
                                onClick={() => onMove(index, 1)}
                                disabled={index === lastIndex}
                                aria-label={`Descendre ${aisle.title}`}
                              >
                                <FaChevronDown />
                              </button>
                            </div>
                          )}
                          <div
                            className="drag-handle"
                            aria-label="Déplacer par glisser-déposer"
                            {...provided.dragHandleProps}
                          >
                            <FaBars />
                          </div>
                        </div>
                      </li>
                    )}
                  </Draggable>
                ))
              ) : (
                <li className="list-group-item text-muted">
                  Aucun rayon trouvé
                </li>
              )}
              {provided.placeholder}
            </ul>
          )}
        </Droppable>
      </DragDropContext>
    </div>
  );
}
