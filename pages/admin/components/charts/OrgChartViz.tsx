import React, { useEffect, useRef } from 'react';
import { select, hierarchy, tree, linkVertical } from 'd3';
import { OrgNode } from '../../types';
import { colors } from '../../colorSystem';

interface OrgChartVizProps {
  data: OrgNode;
}

const OrgChartViz: React.FC<OrgChartVizProps> = ({ data }) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !data) return;

    const width = 800;
    const height = 400;
    const margin = { top: 20, right: 90, bottom: 30, left: 90 };

    // Clear previous render
    select(svgRef.current).selectAll("*").remove();

    const svg = select(svgRef.current)
      .attr("viewBox", `0 0 ${width} ${height}`)
      .append("g")
      .attr("transform", `translate(${width / 2},${margin.top + 20})`);

    // Create hierarchy
    const root = hierarchy(data);
    const treeLayout = tree<OrgNode>().size([width - 200, height - 100]);
    
    // Assign coordinates
    treeLayout(root);

    // Links
    svg.selectAll(".link")
      .data(root.links())
      .enter().append("path")
      .attr("class", "link")
      .attr("d", linkVertical()
        .x((d: any) => d.x)
        .y((d: any) => d.y) as any)
      .attr("fill", "none")
      .attr("stroke", colors.orgChart.linkColor)
      .attr("stroke-width", 2);

    // Nodes
    const node = svg.selectAll(".node")
      .data(root.descendants())
      .enter().append("g")
      .attr("class", "node")
      .attr("transform", (d: any) => `translate(${d.x},${d.y})`);

    // Node circles
    node.append("circle")
      .attr("r", 10)
      .attr("fill", colors.orgChart.nodeColor)
      .attr("stroke", "#fff")
      .attr("stroke-width", 2);

    // Labels (Role)
    node.append("text")
      .attr("dy", -15)
      .attr("text-anchor", "middle")
      .text((d: any) => d.data.role)
      .style("font-size", "12px")
      .style("font-weight", "bold")
      .style("fill", colors.orgChart.textDark);

    // Labels (Name)
    node.append("text")
      .attr("dy", 20)
      .attr("text-anchor", "middle")
      .text((d: any) => d.data.name)
      .style("font-size", "10px")
      .style("fill", colors.orgChart.textLight);

  }, [data]);

  return (
    <div className="w-full overflow-x-auto card-glass rounded-xl p-4 flex justify-center">
      <svg ref={svgRef} width="100%" height="400" className="min-w-150"></svg>
    </div>
  );
};

export default OrgChartViz;