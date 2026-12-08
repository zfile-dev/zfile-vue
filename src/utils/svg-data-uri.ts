export const svgToDataUri = (svgText: string) => {
  const xmlElement = document.createElement('xml')
  xmlElement.innerHTML = svgText

  const rectElement = document.createElement('rect')
  rectElement.setAttribute('width', '100%')
  rectElement.setAttribute('height', '100%')
  rectElement.style.fill = '#ffffff'
  xmlElement.children[0].prepend(rectElement)

  return 'data:image/svg+xml;utf8,' + encodeURIComponent(xmlElement.innerHTML)
}
