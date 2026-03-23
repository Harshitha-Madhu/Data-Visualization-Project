/**
 * NEURAL GALAXY - FINAL INTEGRATED ENGINE
 * Features: Force-Directed Physics, Expand/Collapse, Sidebar Metadata, Semantic Zoom
 */

// 1. DATASET: The "Hidden" Universe (Add as many as you like here)
const fullNodes = [
    { id: "Core AI", type: "star", radius: 22, level: 0, desc: "The central intelligence hub governing all sub-sectors of modern computing." },
    
    // Level 1: Major Hubs
    { id: "NLP", type: "star", radius: 15, level: 1, parent: "Core AI", desc: "Natural Language Processing: Giving machines the ability to understand text and spoken words." },
    { id: "Computer Vision", type: "star", radius: 15, level: 1, parent: "Core AI", desc: "Training computers to interpret and understand the visual world from digital images." },
    { id: "Robotics", type: "star", radius: 15, level: 1, parent: "Core AI", desc: "The branch of technology that deals with the design, construction, and operation of robots." },
    
    // Level 2: Specific Technologies (Planets)
    { id: "GPT-4", type: "planet", radius: 7, level: 2, parent: "NLP", desc: "A massive generative model capable of passing the Bar exam and writing complex code." },
    { id: "BERT", type: "planet", radius: 6, level: 2, parent: "NLP", desc: "Google's breakthrough model for understanding the context of words in search queries." },
    { id: "ResNet", type: "planet", radius: 6, level: 2, parent: "Computer Vision", desc: "A deep residual network that allows for training of hundreds or even thousands of layers." },
    { id: "YOLO", type: "planet", radius: 6, level: 2, parent: "Computer Vision", desc: "You Only Look Once: A real-time object detection system that is incredibly fast." },
    { id: "Sensors", type: "planet", radius: 5, level: 2, parent: "Robotics", desc: "Hardware like LiDAR and Ultrasonic sensors that give robots spatial awareness." },
    { id: "Drones", type: "planet", radius: 5, level: 2, parent: "Robotics", desc: "Unmanned aerial vehicles (UAVs) used for mapping, delivery, and surveillance." }
];

const fullLinks = [
    { source: "Core AI", target: "NLP" },
    { source: "Core AI", target: "Computer Vision" },
    { source: "Core AI", target: "Robotics" },
    { source: "NLP", target: "GPT-4" },
    { source: "NLP", target: "BERT" },
    { source: "Computer Vision", target: "ResNet" },
    { source: "Computer Vision", target: "YOLO" },
    { source: "Robotics", target: "Sensors" },
    { source: "Robotics", target: "Drones" }
];

// 2. STATE MANAGEMENT
let visibleNodes = fullNodes.filter(n => n.level <= 1); // Start with only Core and Hubs
let visibleLinks = fullLinks.filter(l => 
    visibleNodes.find(n => n.id === l.source) && visibleNodes.find(n => n.id === l.target)
);

// 3. INITIALIZE SVG & ZOOM
const svg = d3.select("#galaxy");
let width = window.innerWidth;
let height = window.innerHeight;
const g = svg.append("g"); // Container for all elements

const zoom = d3.zoom()
    .scaleExtent([0.2, 5])
    .on("zoom", (event) => {
        g.attr("transform", event.transform);
        // Semantic Zoom: Show labels only when close enough
        g.selectAll(".label").style("opacity", event.transform.k > 1.1 ? 1 : 0);
    });

svg.call(zoom);

// 4. PHYSICS SIMULATION
const simulation = d3.forceSimulation(visibleNodes)
    .force("link", d3.forceLink(visibleLinks).id(d => d.id).distance(160))
    .force("charge", d3.forceManyBody().strength(-600))
    .force("center", d3.forceCenter(width / 2, height / 2))
    .force("collision", d3.forceCollide().radius(d => d.radius + 15));

// 5. THE UPDATE FUNCTION (Re-renders the Galaxy)
function updateGalaxy() {
    // JOIN LINKS
    const link = g.selectAll(".link")
        .data(visibleLinks, d => `${d.source.id || d.source}-${d.target.id || d.target}`)
        .join(
            enter => enter.append("line").attr("class", "link").style("opacity", 0)
                .call(e => e.transition().duration(500).style("opacity", 1)),
            update => update,
            exit => exit.transition().duration(500).style("opacity", 0).remove()
        );

    // JOIN NODES
    const node = g.selectAll(".node")
        .data(visibleNodes, d => d.id)
        .join(
            enter => enter.append("circle")
                .attr("class", d => `node ${d.type}`)
                .attr("r", 0)
                .on("click", handleInteraction)
                .call(d3.drag()
                    .on("start", dragstarted)
                    .on("drag", dragged)
                    .on("end", dragended))
                .call(enter => enter.transition().duration(500).attr("r", d => d.radius)),
            update => update,
            exit => exit.transition().duration(500).attr("r", 0).remove()
        );

    // JOIN LABELS
    const label = g.selectAll(".label")
        .data(visibleNodes, d => d.id)
        .join(
            enter => enter.append("text").attr("class", "label").text(d => d.id)
                .attr("dy", d => -d.radius - 8).attr("text-anchor", "middle").style("opacity", 0),
            update => update,
            exit => exit.remove()
        );

    // RESTART SIMULATION
    simulation.nodes(visibleNodes);
    simulation.force("link").links(visibleLinks);
    simulation.alpha(0.3).restart();

    simulation.on("tick", () => {
        link.attr("x1", d => d.source.x).attr("y1", d => d.source.y)
            .attr("x2", d => d.target.x).attr("y2", d => d.target.y);
        node.attr("cx", d => d.x).attr("cy", d => d.y);
        label.attr("x", d => d.x).attr("y", d => d.y);
    });
}

// 6. INTERACTION LOGIC (Sidebar & Expansion)
function handleInteraction(event, d) {
    event.stopPropagation(); // Stop zoom from triggering
    
    // Part A: Show Sidebar
    const sidebar = d3.select("#sidebar");
    d3.select("#node-name").text(d.id);
    d3.select("#node-type").text(d.type).style("background", d.type === 'star' ? '#fffde7' : '#4fc3f7');
    d3.select("#node-desc").text(d.desc);
    
    const connCount = fullLinks.filter(l => l.source === d.id || l.target === d.id || l.source.id === d.id || l.target.id === d.id).length;
    d3.select("#node-connections").text(connCount);
    sidebar.classed("hidden", false);

    // Part B: Expand/Collapse (Only for Stars)
    if (d.type !== "star") return;

    const isExpanded = visibleNodes.some(n => n.parent === d.id);
    
    if (isExpanded) {
        // Remove children
        visibleNodes = visibleNodes.filter(n => n.parent !== d.id);
    } else {
        // Add children from hidden pool
        const children = fullNodes.filter(n => n.parent === d.id);
        visibleNodes = [...visibleNodes, ...children];
    }

    // Filter links based on currently visible nodes
    visibleLinks = fullLinks.filter(l => {
        const sId = l.source.id || l.source;
        const tId = l.target.id || l.target;
        return visibleNodes.find(n => n.id === sId) && visibleNodes.find(n => n.id === tId);
    });

    updateGalaxy();
}

// 7. HELPER FUNCTIONS
function dragstarted(event, d) {
    if (!event.active) simulation.alphaTarget(0.3).restart();
    d.fx = d.x; d.fy = d.y;
}
function dragged(event, d) {
    d.fx = event.x; d.fy = event.y;
}
function dragended(event, d) {
    if (!event.active) simulation.alphaTarget(0);
    d.fx = null; d.fy = null;
}

// Close sidebar button
d3.select("#close-btn").on("click", () => {
    d3.select("#sidebar").classed("hidden", true);
});

// Resize window
window.addEventListener('resize', () => {
    width = window.innerWidth;
    height = window.innerHeight;
    svg.attr("width", width).attr("height", height);
    simulation.force("center", d3.forceCenter(width / 2, height / 2));
    simulation.alpha(0.3).restart();
});

// Start the Galaxy
updateGalaxy();
console.log("Galaxy Engine Online. Exploration Active.");