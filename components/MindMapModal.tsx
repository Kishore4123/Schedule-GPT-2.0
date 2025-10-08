import React, { useState, useEffect, useRef } from 'react';
import { XIcon, BrainCircuitIcon, ZoomInIcon, ZoomOutIcon, DownloadIcon } from './IconComponents';
import { generateMindMap } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';

interface MindMapNode {
  id: string;
  label: string;
  level: number;
  children?: MindMapNode[];
  x?: number;
  y?: number;
  color?: string;
}

interface MindMapData {
  title: string;
  nodes: MindMapNode[];
}

interface MindMapModalProps {
  concept: string;
  isOpen: boolean;
  onClose: () => void;
}

const MindMapModal: React.FC<MindMapModalProps> = ({ concept, isOpen, onClose }) => {
  const [mindMapData, setMindMapData] = useState<MindMapData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && concept) {
      loadMindMap();
    }
  }, [isOpen, concept]);

  const loadMindMap = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await generateMindMap(concept);
      setMindMapData(data);
      // Reset view
      setScale(1);
      setPanOffset({ x: 0, y: 0 });
    } catch (error) {
      console.error('Failed to load mind map:', error);
      setError('Failed to generate mind map. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleZoomIn = () => {
    setScale(prev => Math.min(prev * 1.2, 3));
  };

  const handleZoomOut = () => {
    setScale(prev => Math.max(prev / 1.2, 0.3));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setPanOffset({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const downloadMindMap = () => {
    if (!svgRef.current) return;
    
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    canvas.width = 1200;
    canvas.height = 800;
    
    img.onload = () => {
      if (ctx) {
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        
        const link = document.createElement('a');
        link.download = `mindmap-${concept.replace(/\s+/g, '-').toLowerCase()}.png`;
        link.href = canvas.toDataURL();
        link.click();
      }
    };
    
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  const renderNode = (node: MindMapNode, parentX?: number, parentY?: number) => {
    if (!node.x || !node.y) return null;

    const nodeColor = node.color || getColorByLevel(node.level);
    const textSize = Math.max(12 - node.level, 8);
    const nodeRadius = Math.max(40 - node.level * 5, 20);

    return (
      <g key={node.id}>
        {/* Connection line to parent */}
        {parentX !== undefined && parentY !== undefined && (
          <line
            x1={parentX}
            y1={parentY}
            x2={node.x}
            y2={node.y}
            stroke="#64748b"
            strokeWidth="2"
            opacity="0.6"
          />
        )}
        
        {/* Node circle */}
        <circle
          cx={node.x}
          cy={node.y}
          r={nodeRadius}
          fill={nodeColor}
          stroke="#ffffff"
          strokeWidth="3"
          filter="drop-shadow(0 4px 8px rgba(0,0,0,0.1))"
        />
        
        {/* Node text */}
        <text
          x={node.x}
          y={node.y}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={textSize}
          fill="white"
          fontWeight="bold"
          style={{ pointerEvents: 'none' }}
        >
          {wrapText(node.label, nodeRadius)}
        </text>
        
        {/* Render children */}
        {node.children?.map(child => renderNode(child, node.x, node.y))}
      </g>
    );
  };

  const wrapText = (text: string, maxRadius: number) => {
    const maxLength = Math.floor(maxRadius / 3);
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  };

  const getColorByLevel = (level: number) => {
    const colors = [
      '#6366f1', // indigo
      '#8b5cf6', // violet
      '#06b6d4', // cyan
      '#10b981', // emerald
      '#f59e0b', // amber
      '#ef4444', // red
      '#ec4899', // pink
      '#84cc16'  // lime
    ];
    return colors[level % colors.length];
  };

  const calculateNodePositions = (data: MindMapData) => {
    if (!data.nodes.length) return data;

    const centerX = 600;
    const centerY = 400;
    const levelRadius = [0, 150, 250, 350, 450];
    
    const positionedNodes = data.nodes.map((node, index) => {
      if (node.level === 0) {
        // Root node at center
        return { ...node, x: centerX, y: centerY };
      }
      
      // Calculate angle for positioning
      const radius = levelRadius[node.level] || 200 + node.level * 100;
      const angleStep = (2 * Math.PI) / Math.max(data.nodes.filter(n => n.level === node.level).length, 1);
      const angle = angleStep * data.nodes.filter(n => n.level === node.level).findIndex(n => n.id === node.id);
      
      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);
      
      return { ...node, x, y };
    });

    return { ...data, nodes: positionedNodes };
  };

  const processedData = mindMapData ? calculateNodePositions(mindMapData) : null;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-7xl w-full max-h-[95vh] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <BrainCircuitIcon className="w-8 h-8 text-indigo-500 dark:text-indigo-400" />
            <div>
              <h2 className="text-2xl font-bold text-slate-800 dark:text-white">
                Mind Map
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 truncate max-w-md">
                {concept}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Controls */}
            <button
              onClick={handleZoomIn}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              title="Zoom In"
            >
              <ZoomInIcon className="w-5 h-5 text-slate-600 dark:text-slate-300" />
            </button>
            
            <button
              onClick={handleZoomOut}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              title="Zoom Out"
            >
              <ZoomOutIcon className="w-5 h-5 text-slate-600 dark:text-slate-300" />
            </button>
            
            <button
              onClick={downloadMindMap}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              title="Download Mind Map"
              disabled={!processedData}
            >
              <DownloadIcon className="w-5 h-5 text-slate-600 dark:text-slate-300" />
            </button>
            
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              title="Close"
            >
              <XIcon className="w-6 h-6 text-slate-500 dark:text-slate-400" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="relative h-[calc(95vh-120px)] overflow-hidden bg-slate-50 dark:bg-slate-900">
          {error && (
            <div className="absolute top-4 left-4 right-4 p-4 bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg z-10">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <LoadingSpinner />
                <p className="mt-4 text-slate-600 dark:text-slate-400">
                  Generating mind map for "{concept}"...
                </p>
              </div>
            </div>
          ) : processedData ? (
            <div
              ref={containerRef}
              className="w-full h-full cursor-grab active:cursor-grabbing"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            >
              <svg
                ref={svgRef}
                width="100%"
                height="100%"
                viewBox="0 0 1200 800"
                style={{
                  transform: `scale(${scale}) translate(${panOffset.x}px, ${panOffset.y}px)`
                }}
              >
                {/* Background */}
                <rect width="100%" height="100%" fill="transparent" />
                
                {/* Render all nodes */}
                {processedData.nodes.map(node => 
                  node.level === 0 ? renderNode(node) : null
                )}
                {processedData.nodes.map(node => 
                  node.level > 0 ? renderNode(node) : null
                )}
              </svg>
            </div>
          ) : null}

          {/* Instructions */}
          {processedData && (
            <div className="absolute bottom-4 left-4 bg-white dark:bg-slate-800 p-3 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                🖱️ Drag to pan • 🔍 Use zoom controls • 💾 Download as image
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MindMapModal;