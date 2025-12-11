import React, { useState } from 'react';
import { Plus, Check, X } from 'lucide-react';

interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

interface ChecklistNotesProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export const ChecklistNotes: React.FC<ChecklistNotesProps> = ({ 
  value, 
  onChange, 
  placeholder = "Add notes or checklist items..." 
}) => {
  const [showChecklist, setShowChecklist] = useState(false);
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>([]);
  const [newItemText, setNewItemText] = useState('');

  // Parse existing value to extract checklist items and regular notes
  React.useEffect(() => {
    const lines = value.split('\n');
    const items: ChecklistItem[] = [];
    let regularNotes = '';

    lines.forEach(line => {
      const checkboxMatch = line.match(/^\[([x ])\] (.+)$/);
      if (checkboxMatch) {
        items.push({
          id: Date.now().toString() + Math.random(),
          text: checkboxMatch[2],
          completed: checkboxMatch[1] === 'x'
        });
      } else if (line.trim()) {
        regularNotes += line + '\n';
      }
    });

    setChecklistItems(items);
    if (items.length > 0) {
      setShowChecklist(true);
    }
  }, []);

  const addChecklistItem = () => {
    if (!newItemText.trim()) return;
    
    const newItem: ChecklistItem = {
      id: Date.now().toString(),
      text: newItemText.trim(),
      completed: false
    };
    
    const updatedItems = [...checklistItems, newItem];
    setChecklistItems(updatedItems);
    setNewItemText('');
    updateValue(updatedItems);
  };

  const toggleItem = (id: string) => {
    const updatedItems = checklistItems.map(item =>
      item.id === id ? { ...item, completed: !item.completed } : item
    );
    setChecklistItems(updatedItems);
    updateValue(updatedItems);
  };

  const removeItem = (id: string) => {
    const updatedItems = checklistItems.filter(item => item.id !== id);
    setChecklistItems(updatedItems);
    updateValue(updatedItems);
  };

  const updateValue = (items: ChecklistItem[]) => {
    const regularNotes = value.split('\n').filter(line => 
      !line.match(/^\[([x ])\] (.+)$/) && line.trim()
    ).join('\n');
    
    const checklistText = items.map(item => 
      `[${item.completed ? 'x' : ' '}] ${item.text}`
    ).join('\n');
    
    const combinedValue = [regularNotes, checklistText].filter(Boolean).join('\n');
    onChange(combinedValue);
  };

  const handleNotesChange = (newNotes: string) => {
    const checklistText = checklistItems.map(item => 
      `[${item.completed ? 'x' : ' '}] ${item.text}`
    ).join('\n');
    
    const combinedValue = [newNotes, checklistText].filter(Boolean).join('\n');
    onChange(combinedValue);
  };

  const regularNotes = value.split('\n').filter(line => 
    !line.match(/^\[([x ])\] (.+)$/)
  ).join('\n').trim();

  return (
    <div className="space-y-3">
      <textarea
        value={regularNotes}
        onChange={(e) => handleNotesChange(e.target.value)}
        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        rows={3}
        placeholder={placeholder}
      />
      
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowChecklist(!showChecklist)}
          className="flex items-center gap-1 px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
        >
          <Check className="w-4 h-4" />
          {showChecklist ? 'Hide Checklist' : 'Add Checklist'}
        </button>
      </div>

      {showChecklist && (
        <div className="border border-gray-200 rounded-lg p-3 bg-gray-50">
          <div className="space-y-2 mb-3">
            {checklistItems.map(item => (
              <div key={item.id} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                    item.completed 
                      ? 'bg-green-500 border-green-500 text-white' 
                      : 'border-gray-300 hover:border-green-400'
                  }`}
                >
                  {item.completed && <Check className="w-3 h-3" />}
                </button>
                <span className={`flex-1 ${item.completed ? 'line-through text-gray-500' : ''}`}>
                  {item.text}
                </span>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="p-1 text-red-500 hover:bg-red-100 rounded"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
          
          <div className="flex gap-2">
            <input
              type="text"
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addChecklistItem()}
              placeholder="Add checklist item..."
              className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={addChecklistItem}
              className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};